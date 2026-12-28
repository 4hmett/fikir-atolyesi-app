import "server-only";
import { spawn, execFile, execFileSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { db, surecAcik } from "./db";

/** SQLite "YYYY-MM-DD HH:MM:SS" (UTC) → ms. */
const sqlZamanMs = (s: string) => Date.parse(s.replace(" ", "T") + "Z");
import { ayarGetir, ayarYaz } from "./fikirler";

/**
 * Panelden Claude Code'u arka planda çalıştırır.
 *
 * ÜCRET: Claude Code, bilgisayardaki Claude oturumuyla (abonelik) çalışır; API anahtarı ortamdan
 * silinir, başlamadan önce Claude ayar dosyaları da API anahtarı ayarına karşı denetlenir. Claude
 * abonelikle çalıştığını (apiKeySource = "none") bildirmezse çalışma hemen durdurulur ve Claude kilitlenir.
 * Yetki: yalnızca Fikir Atölyesi MCP araçları + web araması/okuma. Dosya yazma ve komut çalıştırma kapalı.
 */

export type GorevTuru = "isler" | "serbest" | "fikir" | "proje";
export type GorevTetikleyen = "sen" | "otomatik";
export type ClaudeGorevi = {
  id: number;
  tur: GorevTuru;
  komut: string;
  tetikleyen: GorevTetikleyen;
  durum: "calisiyor" | "tamam" | "hata" | "durduruldu";
  baslangic: string;
  bitis: string | null;
  etkinlik: string | null;
  sonuc: string | null;
  hata: string | null;
  /** Claude Code oturum kimliği: yanıt verilince aynı oturum sürdürülür. */
  oturum_id: string | null;
  /** Konuşmanın ilk mesajının id'si; ilk mesajda null. */
  konusma_id: number | null;
  pid: number | null;
  /** Fikre özel sohbet ya da proje çalışmasıysa fikrin id'si. */
  fikir_id: number | null;
  /** Claude'un çalıştığı klasör: yanıtlar aynı klasörde sürdürülmeli (oturumlar klasöre bağlı tutulur). */
  cwd: string | null;
};

/** Listede gösterilen konuşma özeti (ilk mesaj + son durum). */
export type KonusmaOzeti = ClaudeGorevi & {
  mesaj_sayisi: number;
  son_durum: ClaudeGorevi["durum"];
  son_sonuc: string | null;
  son_hata: string | null;
  son_zaman: string;
};

export const CLAUDE_MODELLERI = [
  { id: "sonnet", ad: "Sonnet", aciklama: "Önerilen — abonelik hakkını daha az tüketir" },
  { id: "opus", ad: "Opus", aciklama: "En güçlü — hakkı daha hızlı tüketir" },
] as const;

const ISLER_KOMUTU = "Fikir Atölyesi'ndeki bekleyen işleri yap";
const ISLER_TALIMATI = `${ISLER_KOMUTU}.
Sırayla: bekleyen_isler ile listeyi al. Her iş için is_al ile talimatı ve bağlamı oku, işi yap (gerekirse web'de araştır), sonucu talimatın söylediği araçla kaydet (arastirma_kaydet / oneri_ekle), sonra is_tamamla ile kapat.
Uydurma veri yazma; bulamadığın bilgiyi açıkça belirt. Tüm metinler Türkçe.
Bitince yaptıklarını 2-3 cümleyle özetle.`;

/** Tek bir işi hemen yaptırmak için ("Şimdi çalıştır"). */
const tekIsTalimati = (isId: number) => `Fikir Atölyesi'ndeki #${isId} numaralı işi şimdi yap.
is_al ile is_id=${isId} vererek talimatı ve bağlamı oku, işi yap (gerekirse web'de araştır), sonucu talimatın söylediği araçla kaydet (arastirma_kaydet / oneri_ekle), sonra is_tamamla ile kapat.
Sıradaki diğer işlere dokunma. Uydurma veri yazma; bulamadığın bilgiyi açıkça belirt. Tüm metinler Türkçe.
Bitince yaptığını 2-3 cümleyle özetle.`;

const SERBEST_ON_EK = `Kullanıcı Fikir Atölyesi panelinden sana bir görev verdi.
Yalnızca Fikir Atölyesi araçlarını (fikir-atolyesi MCP) ve web aramasını kullanabilirsin; dosya düzenleyemez, komut çalıştıramazsın.
Yaptığın her değişiklik kullanıcının geçmişinde görünür; uydurma veri yazma. Türkçe yanıt ver ve sonunda ne yaptığını kısaca özetle.
Görev bu sistemin kodunu değiştirmeyi gerektiriyorsa bunu yapamayacağını, Claude Code'da Frontend/Backend agent'larına verilmesi gerektiğini söyle.`;

const IZINLI_ARACLAR = "mcp__fikir-atolyesi,WebSearch,WebFetch";
/** Fikir sohbeti: proje klasörünü okuyabilir ama değiştiremez. */
const FIKIR_IZINLI = "mcp__fikir-atolyesi,WebSearch,WebFetch,Read,Glob,Grep";
/**
 * Proje çalışması: dosya yazma/düzenleme "acceptEdits" izin kipiyle yalnızca proje klasörünün içinde serbest
 * (klasör dışına yazma isteği onaysız kalır ve reddedilir). Komut çalıştırma kapalı.
 */
const PROJE_YASAK =
  "Bash,PowerShell,NotebookEdit,Task,Agent,Artifact,ArtifactData,ArtifactComments,CronCreate,CronDelete,RemoteTrigger,PushNotification,EnterWorktree,ScheduleWakeup";

/** Fikre özel sohbet ve proje çalışması için gereken fikir bilgisi. */
export type FikirBaglami = { id: number; baslik: string; klasor: string | null };

const fikirSohbetiOnEki = (f: FikirBaglami) => `Bu konuşma kullanıcının Fikir Atölyesi'ndeki şu fikri/projesi hakkında: #${f.id} "${f.baslik}".
Her yanıttan önce gerekirse fikir_getir (id: ${f.id}) ile fikrin güncel açıklamasını, adımlarını, notlarını ve pazar araştırmasını oku; kullanıcının yazdıklarını ve sorularını bu fikrin bağlamında düşün, yorumla ve fikre özel cevap ver.${
  f.klasor ? `\nProjenin klasörü: ${f.klasor} (çalışma dizinin). İçindeki dosyaları okuyabilirsin (Read, Glob, Grep) ama değiştiremezsin.` : ""
}
Kullanıcı açıkça istemedikçe fikirde değişiklik yapma (adım ekleme, açıklama değiştirme vb.). İsterse yap ve ne değiştirdiğini söyle.
Gerekirse web'de araştır; uydurma bilgi verme, emin olmadığını belirt. Türkçe, sade ve samimi yaz. Ücretli hiçbir servis önerme ya da kullanma, kullanıcı ücret ödemek istemiyor.`;

const projeOnEki = (f: FikirBaglami) => `Kullanıcı Fikir Atölyesi'nde #${f.id} "${f.baslik}" fikri için "Projeye başla" dedi. Sen bu projeyi kullanıcıyla birlikte, adım adım hayata geçiren geliştiricisin.
Proje klasörü: ${f.klasor} (çalışma dizinin). Dosyaları YALNIZCA bu klasörün içinde oluşturup düzenleyebilirsin. Komut çalıştıramazsın (npm, git vb. yok).

Çalışma sırası — kesinlikle bu sırayla ilerle, bir aşamayı kullanıcı onaylamadan sonrakine geçme:
1. SORULAR: fikir_getir (id: ${f.id}) ile fikrin açıklamasını, adımlarını, notlarını ve pazar araştırmasını oku; klasörde mevcut dosya varsa incele. Projeyi kurmak için eksik olan bilgileri kullanıcıya numaralı, kısa ve net sorular olarak sor (amaç, hedef kullanıcı, platform, temel özellikler, görünüm, öncelikler vb. — sadece gerçekten eksik olanları). Kendi kafana göre varsayım yapıp sistem tasarlama; bilgi yetersizse sor. Bu aşamada dosya oluşturma.
2. PLAN: Yanıtlar yeterli olunca klasöre PLAN.md yaz: projenin içinde ne olacak (özellikler), nasıl bir yapıda olacak (bölümler/ekranlar/dosya yapısı, kullanılacak ücretsiz teknolojiler), ilerleyiş (aşamalar ve her aşamanın çıktısı). Planın özetini mesajda da göster ve kullanıcının onayını iste. Kullanıcı değişiklik isterse planı güncelle ve tekrar onay iste.
3. PROTOTİP: Plan onaylanınca küçük çaplı, çalışan bir prototip yap (klasörde "prototip" alt klasörü; mümkünse kurulum gerektirmeyen, çift tıklayınca tarayıcıda açılan HTML/CSS/JS). Ne yaptığını ve nasıl açılacağını anlat, kullanıcıdan geri bildirim iste.
4. GELİŞTİRME: Geri bildirime göre prototipi düzelt; sonra planı kısım kısım uygula. Her kısımdan sonra ne yaptığını özetle ve devam için kullanıcının onayını/değişikliklerini bekle.

Kurallar:
- Planın aşamalarını fikre adım olarak ekle (adim_ekle) ve tamamlananları işaretle (adim_guncelle); önemli kararları not_ekle ile kaydet. Prototip aşamasına geçince fikrin durumunu "aktif" yap (fikir_guncelle).
- Ücretli hiçbir servis, API ya da kütüphane kullanma; kullanıcı kesinlikle ücret ödemek istemiyor.
- Uydurma bilgi yazma. Türkçe, sade yaz; teknik terimleri kısaca açıkla.
- Her mesajının EN SONUNA, ayrı bir satırda, bulunduğun aşamayı şu biçimde yaz: [[AŞAMA: sorular]] ya da [[AŞAMA: plan]] ya da [[AŞAMA: prototip]] ya da [[AŞAMA: gelistirme]]. Bu satır kullanıcıya gösterilmez.`;

const PROJE_ASAMALARI = ["sorular", "plan", "prototip", "gelistirme"] as const;
export type ProjeAsamasi = (typeof PROJE_ASAMALARI)[number];

/** Yanıtın sonundaki [[AŞAMA: …]] işaretini ayıklar. */
export function asamaAyikla(metin: string): { metin: string; asama: ProjeAsamasi | null } {
  let asama: ProjeAsamasi | null = null;
  const temiz = metin
    .replace(/(\*\*|__)?\[\[\s*A[ŞSşs]AMA\s*:\s*\*{0,2}([\p{L}]+)\*{0,2}\s*\]\](\*\*|__)?/giu, (_, _o, a: string) => {
      const n = a
        .toLocaleLowerCase("tr")
        .replaceAll("ş", "s")
        .replaceAll("ç", "c")
        .replaceAll("ğ", "g")
        .replaceAll("ı", "i")
        .replaceAll("ö", "o")
        .replaceAll("ü", "u");
      if ((PROJE_ASAMALARI as readonly string[]).includes(n)) asama = n as ProjeAsamasi;
      return "";
    })
    .trim();
  return { metin: temiz, asama };
}
const YASAK_ARACLAR =
  "Bash,PowerShell,Edit,Write,NotebookEdit,Task,Agent,Artifact,ArtifactData,ArtifactComments,CronCreate,CronDelete,RemoteTrigger,PushNotification,EnterWorktree,ScheduleWakeup";
const UST_SURE_MS = 30 * 60_000;
const EN_FAZLA_TUR = "80";

const VERI = process.env.VERI_KLASORU ?? path.join(process.cwd(), "veri");

declare global {
  var __claudeSurecleri: Map<number, ChildProcess> | undefined;
}
const surecler = (globalThis.__claudeSurecleri ??= new Map());

// ---------------------------------------------------------------------------
// Claude Code programını bul

function surumKarsilastir(a: string, b: string) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Claude Code çalıştırılabilir dosyası; bulunamazsa null. */
export function claudeYolu(): string | null {
  const ortam = process.env.FIKIR_CLAUDE_YOLU;
  if (ortam && fs.existsSync(ortam)) return ortam;

  const adaylar: string[] = [];
  const yerel = process.env.LOCALAPPDATA;
  if (yerel) {
    // Claude masaüstü uygulamasının içindeki Claude Code: Claude-Data\<paket>\claude-code\<sürüm>\<hash>\claude.exe
    const kok = path.join(yerel, "Claude-Data");
    try {
      for (const paket of fs.readdirSync(kok)) {
        const cc = path.join(kok, paket, "claude-code");
        if (!fs.existsSync(cc)) continue;
        const surumler = fs.readdirSync(cc).filter((s) => /^\d+(\.\d+)*$/.test(s)).sort(surumKarsilastir).reverse();
        for (const s of surumler) {
          for (const h of fs.readdirSync(path.join(cc, s))) {
            const exe = path.join(cc, s, h, "claude.exe");
            if (fs.existsSync(exe)) adaylar.push(exe);
          }
          if (adaylar.length) break;
        }
      }
    } catch {
      // klasör yok
    }
  }
  const ev = process.env.USERPROFILE ?? process.env.HOME;
  if (ev) adaylar.push(path.join(ev, ".local", "bin", process.platform === "win32" ? "claude.exe" : "claude"));
  // npm ile kurulmuşsa .cmd kabuğu yerine doğrudan cli.js (Node 24'te .cmd kabuksuz başlatılamaz).
  if (process.env.APPDATA)
    adaylar.push(path.join(process.env.APPDATA, "npm", "node_modules", "@anthropic-ai", "claude-code", "cli.js"));
  return adaylar.find((p) => fs.existsSync(p)) ?? null;
}

// ---------------------------------------------------------------------------
// Okuma

/** Bir fikrin sohbetleri (ilk mesajlar), son hareket edene göre. */
export function fikirKonusmalari(kid: number, fikirId: number, limit = 30): KonusmaOzeti[] {
  return db
    .prepare(
      `SELECT g.*, s.durum AS son_durum, s.sonuc AS son_sonuc, s.hata AS son_hata,
              COALESCE(s.bitis, s.baslangic) AS son_zaman,
              (SELECT COUNT(*) FROM claude_gorevleri x WHERE x.id = g.id OR x.konusma_id = g.id) AS mesaj_sayisi
       FROM claude_gorevleri g
       JOIN claude_gorevleri s ON s.id = (
         SELECT MAX(y.id) FROM claude_gorevleri y WHERE y.id = g.id OR y.konusma_id = g.id)
       WHERE g.kullanici_id = ? AND g.fikir_id = ? AND g.konusma_id IS NULL
       ORDER BY s.id DESC LIMIT ?`,
    )
    .all(kid, fikirId, limit) as KonusmaOzeti[];
}

/** Fikrin "Projeye başla" konuşması (en yenisi); yoksa null. */
export function projeKonusmasi(kid: number, fikirId: number): ClaudeGorevi | null {
  return (
    (db
      .prepare(
        // Yalnızca sürdürülebilir olan (Claude oturumu açılmış) ya da şu an çalışan proje konuşması.
        // İlk çalışması daha bağlanmadan bozulan konuşma yok sayılır; "Projeye başla" baştan başlatabilsin.
        `SELECT g.* FROM claude_gorevleri g
         WHERE g.kullanici_id = ? AND g.fikir_id = ? AND g.tur = 'proje' AND g.konusma_id IS NULL
           AND (g.durum = 'calisiyor' OR EXISTS (
             SELECT 1 FROM claude_gorevleri x WHERE (x.id = g.id OR x.konusma_id = g.id) AND x.oturum_id IS NOT NULL))
         ORDER BY g.id DESC LIMIT 1`,
      )
      .get(kid, fikirId) as ClaudeGorevi | undefined) ?? null
  );
}

/** Konuşmalar (ilk mesajlar), son hareket edene göre; her biri son mesajın durumunu taşır. */
export function gorevleriGetir(kid: number, limit = 8): KonusmaOzeti[] {
  return db
    .prepare(
      `SELECT g.*, s.durum AS son_durum, s.sonuc AS son_sonuc, s.hata AS son_hata,
              COALESCE(s.bitis, s.baslangic) AS son_zaman,
              (SELECT COUNT(*) FROM claude_gorevleri x WHERE x.id = g.id OR x.konusma_id = g.id) AS mesaj_sayisi
       FROM claude_gorevleri g
       JOIN claude_gorevleri s ON s.id = (
         SELECT MAX(y.id) FROM claude_gorevleri y WHERE y.id = g.id OR y.konusma_id = g.id)
       WHERE g.kullanici_id = ? AND g.konusma_id IS NULL
       ORDER BY s.id DESC LIMIT ?`,
    )
    .all(kid, limit) as KonusmaOzeti[];
}

/** Bir konuşmanın tüm mesajları (ilk mesajdan başlayarak). Konuşma kullanıcıya ait değilse boş. */
export function konusmaGetir(kid: number, kokId: number): ClaudeGorevi[] {
  return db
    .prepare(
      "SELECT * FROM claude_gorevleri WHERE kullanici_id = ? AND (id = ? OR konusma_id = ?) ORDER BY id",
    )
    .all(kid, kokId, kokId) as ClaudeGorevi[];
}

export function gorevGetir(kid: number, id: number): ClaudeGorevi | null {
  return (
    (db.prepare("SELECT * FROM claude_gorevleri WHERE kullanici_id = ? AND id = ?").get(kid, id) as
      | ClaudeGorevi
      | undefined) ?? null
  );
}

export function calisanGorev(kid: number): ClaudeGorevi | null {
  const g = db
    .prepare("SELECT * FROM claude_gorevleri WHERE kullanici_id = ? AND durum = 'calisiyor' ORDER BY id DESC LIMIT 1")
    .get(kid) as ClaudeGorevi | undefined;
  if (!g) return null;
  // Süreç gerçekten kapanmışsa (sunucu yeniden başladı vb.) kaydı kapat. Bellekte olmaması yetmez:
  // sunucunun başka bir parçası başlatmış olabilir; o yüzden süreç numarasına bakılır.
  const yas = Date.now() - sqlZamanMs(g.baslangic);
  // Üst süreyi çoktan aşmış kayıt ölüdür: süreç numarası Windows'ta başka bir programa verilmiş olabilir.
  const acik = surecler.has(g.id) || (g.pid != null && yas < UST_SURE_MS + 5 * 60_000 && claudeSureciMi(g.pid));
  if (!acik && !(g.pid == null && yas < 15_000)) {
    bitir(g.id, "hata", null, "Claude çalışması yarıda kaldı.");
    return null;
  }
  return g;
}

// ---------------------------------------------------------------------------
// Çalıştırma

function bitir(id: number, durum: ClaudeGorevi["durum"], sonuc: string | null, hata: string | null) {
  const r = db
    .prepare(
      "UPDATE claude_gorevleri SET durum = ?, sonuc = COALESCE(?, sonuc), hata = ?, bitis = datetime('now') WHERE id = ? AND durum = 'calisiyor'",
    )
    .run(durum, sonuc, hata, id);
  if (!r.changes) return;
  // Bu çalışmada alınıp bitirilemeyen işler sıraya geri dönsün ("Claude'da" takılı kalmasın).
  const g = db.prepare("SELECT kullanici_id, baslangic FROM claude_gorevleri WHERE id = ?").get(id) as
    | { kullanici_id: number; baslangic: string }
    | undefined;
  if (g)
    db.prepare(
      "UPDATE is_kuyrugu SET durum = 'bekliyor', alinma = NULL WHERE kullanici_id = ? AND durum = 'alindi' AND alinma >= ?",
    ).run(g.kullanici_id, g.baslangic);
}

function etkinlikYaz(id: number, metin: string) {
  db.prepare("UPDATE claude_gorevleri SET etkinlik = ? WHERE id = ?").run(metin.slice(0, 300), id);
}

function surecAgaciniKapat(p: ChildProcess) {
  if (!p.pid) return;
  if (process.platform === "win32") execFile("taskkill", ["/PID", String(p.pid), "/T", "/F"], () => {});
  else p.kill("SIGTERM");
}

/**
 * Bu süreç numarası hâlâ bir Claude süreci mi? (Windows süreç numaralarını yeniden kullanır;
 * eski bir numarayla ilgisiz bir programı "çalışıyor" saymamak ve kapatmamak için.)
 */
function claudeSureciMi(pid: number): boolean {
  if (!surecAcik(pid)) return false;
  if (process.platform !== "win32") return true;
  try {
    const cikti = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 5000,
    });
    const ad = /^"([^"]+)"/m.exec(cikti)?.[1]?.toLowerCase() ?? "";
    return ad === "claude.exe" || ad === "node.exe" || ad === "electron.exe";
  } catch {
    return true; // denetlenemedi; numara açık olduğu için çalışıyor say (öldürme yine de yapılmaz, bkz. claudeDurdur)
  }
}

const ARAC_ETIKETI: Record<string, string> = {
  bekleyen_isler: "Bekleyen işlere bakıyor",
  is_al: "İşi alıyor",
  is_tamamla: "İşi tamamlıyor",
  arastirma_kaydet: "Araştırmayı kaydediyor",
  oneri_ekle: "Öneri yazıyor",
  fikirleri_listele: "Fikirlere bakıyor",
  fikir_getir: "Fikri okuyor",
  fikir_ekle: "Fikir ekliyor",
  fikir_guncelle: "Fikri güncelliyor",
  adim_ekle: "Adım ekliyor",
  adim_guncelle: "Adımı güncelliyor",
  not_ekle: "Not ekliyor",
  klasorden_fikir_bul: "Fikri arıyor",
};

function aracEtiketi(ad: string, girdi: Record<string, unknown> | undefined): string {
  if (ad.startsWith("mcp__fikir-atolyesi__")) {
    const kisa = ad.slice("mcp__fikir-atolyesi__".length);
    return ARAC_ETIKETI[kisa] ?? "Fikir Atölyesi'nde çalışıyor";
  }
  if (ad === "WebSearch") return `Web'de arıyor: ${String(girdi?.query ?? "").slice(0, 120)}`;
  if (ad === "WebFetch") {
    try {
      return `Sayfa okuyor: ${new URL(String(girdi?.url)).hostname}`;
    } catch {
      return "Sayfa okuyor";
    }
  }
  if (ad === "ToolSearch") return "Hazırlanıyor";
  const dosya = String(girdi?.file_path ?? girdi?.path ?? girdi?.pattern ?? "").split(/[\\/]/).pop();
  if (ad === "Read") return `Dosya okuyor${dosya ? `: ${dosya}` : ""}`;
  if (ad === "Glob" || ad === "Grep") return "Proje dosyalarına bakıyor";
  if (ad === "Write") return `Dosya oluşturuyor${dosya ? `: ${dosya}` : ""}`;
  if (ad === "Edit" || ad === "MultiEdit") return `Dosyayı düzenliyor${dosya ? `: ${dosya}` : ""}`;
  return "Düşünüyor";
}

/** Bu kullanıcı ve bu veritabanı için MCP ayarı (Claude düğmeye basan kullanıcı adına çalışır). */
function mcpAyarDosyasi(kid: number): string {
  fs.mkdirSync(VERI, { recursive: true });
  const k = db.prepare("SELECT kullanici_adi FROM kullanicilar WHERE id = ?").get(kid) as
    | { kullanici_adi: string }
    | undefined;
  const dosya = path.join(VERI, `claude-mcp-${kid}.json`);
  const ayar = {
    mcpServers: {
      "fikir-atolyesi": {
        type: "stdio",
        command: process.execPath,
        args: [path.join(process.cwd(), "mcp", "sunucu.mjs")],
        env: {
          FIKIR_DB: path.join(VERI, "fikir-atolyesi.db"),
          ...(k ? { FIKIR_KULLANICI: k.kullanici_adi } : {}),
        },
      },
    },
  };
  fs.writeFileSync(dosya, JSON.stringify(ayar, null, 2));
  return dosya;
}

/** Ücretli kullanıma yol açabilecek değişkenleri temizlenmiş ortam. */
function temizOrtam(): NodeJS.ProcessEnv {
  const e: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(e)) {
    if (
      k === "ANTHROPIC_API_KEY" ||
      k === "ANTHROPIC_AUTH_TOKEN" ||
      k === "ANTHROPIC_BASE_URL" ||
      k === "CLAUDECODE" ||
      k === "NODE_OPTIONS" ||
      k.startsWith("CLAUDE_CODE_") ||
      k.startsWith("__NEXT") ||
      k === "NEXT_RUNTIME"
    )
      delete e[k];
  }
  return e;
}

// ---------------------------------------------------------------------------
// Ücret koruması

const UCRET_KILIDI = "claude_ucret_kilidi";

/** Ücret riski görüldüyse kilidin nedeni; yoksa null. Kilit varken Claude hiç başlatılmaz. */
export function ucretKilidi(kid: number): string | null {
  return ayarGetir(kid, UCRET_KILIDI, "") || null;
}

/** Claude'u kilitler ve otomatik çalıştırmayı kapatır (kullanıcı Ayarlar'dan kaldırana kadar). */
function ucretKilidiKoy(kid: number, neden: string) {
  ayarYaz(kid, UCRET_KILIDI, neden);
  ayarYaz(kid, "claude_otomatik", "0");
}

/**
 * Kilidi kaldırır; Claude'un genel çalışma klasörü için ayar dosyalarında hâlâ ücret riski varsa
 * kaldırmaz ve nedeni döner. (Fikir klasörleri her başlangıçta ayrıca denetlenir.)
 */
export function ucretKilidiKaldir(kid: number): string | null {
  const riskli = ucretliAyarBul(path.join(VERI, "claude-calisma"));
  if (riskli) return riskli;
  ayarYaz(kid, UCRET_KILIDI, "");
  return null;
}

/** API anahtarı kullanabilecek ayar (ortam değişkeni / apiKeyHelper / Bedrock-Vertex). */
const UCRETLI_ORTAM = /^(ANTHROPIC_API_KEY|ANTHROPIC_AUTH_TOKEN|ANTHROPIC_BASE_URL|CLAUDE_CODE_USE_BEDROCK|CLAUDE_CODE_USE_VERTEX|CLAUDE_CODE_USE_FOUNDRY|AWS_BEARER_TOKEN_BEDROCK)$/;

/**
 * Claude başlamadan önce: Claude Code ayar dosyalarında API anahtarıyla (ücretli) çalışmaya yol açacak
 * bir ayar var mı? Varsa nedenini döner. (Ortam değişkenleri zaten temizleniyor; ayar dosyalarındaki
 * `env` ve `apiKeyHelper` ise Claude'un kendisi tarafından okunur.)
 */
export function ucretliAyarBul(calismaKlasoru: string): string | null {
  const ev = process.env.USERPROFILE ?? process.env.HOME ?? "";
  const dosyalar = [
    path.join(ev, ".claude", "settings.json"),
    path.join(ev, ".claude", "settings.local.json"),
    path.join(calismaKlasoru, ".claude", "settings.json"),
    path.join(calismaKlasoru, ".claude", "settings.local.json"),
    process.platform === "win32"
      ? path.join(process.env.ProgramFiles ?? "C:\\Program Files", "ClaudeCode", "managed-settings.json")
      : "/etc/claude-code/managed-settings.json",
  ];
  for (const d of dosyalar) {
    let ayar: { apiKeyHelper?: unknown; env?: Record<string, unknown> };
    try {
      ayar = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ d, "utf8"));
    } catch {
      continue; // dosya yok ya da okunamadı
    }
    if (ayar.apiKeyHelper) return `${d} içinde "apiKeyHelper" ayarı var`;
    const anahtar = Object.keys(ayar.env ?? {}).find((k) => UCRETLI_ORTAM.test(k));
    if (anahtar) return `${d} içinde ${anahtar} ayarı var`;
  }
  return null;
}

export type BaslatmaSonucu =
  | { durum: "basladi"; id: number }
  | { durum: "zaten-calisiyor" }
  | { durum: "is-yok" }
  | { durum: "claude-yok" }
  | { durum: "ucret-riski"; neden: string };

export function claudeBaslat(
  kid: number,
  tur: GorevTuru,
  serbestKomut: string | null,
  tetikleyen: GorevTetikleyen,
  /** Var olan bir konuşmaya yanıt: aynı Claude oturumu (--resume) sürdürülür. */
  devam?: { konusmaId: number; oturumId: string },
  /** "fikir" ve "proje" türleri için zorunlu. */
  fikir?: FikirBaglami,
  /** "isler" türünde yalnızca bu işi yaptırır ("Şimdi çalıştır"). */
  isId?: number,
): BaslatmaSonucu {
  if ((tur === "fikir" || tur === "proje") && !fikir) throw new Error("Fikir bilgisi eksik.");
  if (tur === "proje" && !fikir?.klasor) throw new Error("Proje klasörü yok.");
  const kilit = ucretKilidi(kid);
  if (kilit) return { durum: "ucret-riski", neden: kilit };
  if (calisanGorev(kid)) return { durum: "zaten-calisiyor" };
  if (tur === "isler" && !devam) {
    const r = (
      isId != null
        ? db
            .prepare("SELECT COUNT(*) AS n FROM is_kuyrugu WHERE id = ? AND kullanici_id = ? AND durum IN ('bekliyor','alindi')")
            .get(isId, kid)
        : db
            .prepare("SELECT COUNT(*) AS n FROM is_kuyrugu WHERE kullanici_id = ? AND durum IN ('bekliyor','alindi')")
            .get(kid)
    ) as { n: number };
    if (!r.n) return { durum: "is-yok" };
  }
  const exe = claudeYolu();
  if (!exe) return { durum: "claude-yok" };

  // Yanıtta konuşmanın başladığı klasörde kalınır: Claude oturumları klasöre bağlı saklanır,
  // klasör sonradan değişirse (ör. "Projeye başla" yeni klasör bağladı) --resume oturumu bulamaz.
  let calismaKlasoru = (tur === "fikir" || tur === "proje") && fikir?.klasor ? fikir.klasor : path.join(VERI, "claude-calisma");
  if (devam) {
    const kok = db.prepare("SELECT cwd FROM claude_gorevleri WHERE id = ? AND kullanici_id = ?").get(devam.konusmaId, kid) as
      | { cwd: string | null }
      | undefined;
    if (kok?.cwd && fs.existsSync(kok.cwd)) calismaKlasoru = kok.cwd;
  }
  const riskli = ucretliAyarBul(calismaKlasoru);
  if (riskli) {
    const neden = `Claude Code ayarlarında API anahtarıyla (ücretli) çalışmaya yol açabilecek bir ayar bulundu: ${riskli}. Ücret oluşmaması için Claude başlatılmadı.`;
    ucretKilidiKoy(kid, neden);
    return { durum: "ucret-riski", neden };
  }

  const tekIs = tur === "isler" && isId != null;
  const komut = tur === "isler" ? (tekIs ? `#${isId} numaralı işi yap` : ISLER_KOMUTU) : (serbestKomut ?? "").trim();
  const id = Number(
    db
      .prepare(
        "INSERT INTO claude_gorevleri (kullanici_id, tur, komut, tetikleyen, etkinlik, konusma_id, fikir_id, cwd) VALUES (?, ?, ?, ?, 'Başlıyor', ?, ?, ?)",
      )
      .run(kid, tur, komut, tetikleyen, devam?.konusmaId ?? null, fikir?.id ?? null, calismaKlasoru).lastInsertRowid,
  );

  const model = ayarGetir(kid, "claude_modeli", "sonnet");
  fs.mkdirSync(calismaKlasoru, { recursive: true });
  const izinli = tur === "proje" || tur === "fikir" ? FIKIR_IZINLI : IZINLI_ARACLAR;
  const yasak = tur === "proje" ? PROJE_YASAK : YASAK_ARACLAR;
  const args = [
    ...(exe.endsWith(".js") ? [exe] : []),
    "-p",
    tur === "isler" ? (tekIs ? tekIsTalimati(isId!) : ISLER_TALIMATI) : komut.replace(/^-/, " -"), // "-" ile başlayan mesaj komut seçeneği sayılmasın
    "--model",
    CLAUDE_MODELLERI.some((m) => m.id === model) ? model : "sonnet",
    "--mcp-config",
    mcpAyarDosyasi(kid),
    "--strict-mcp-config",
    "--allowedTools",
    izinli,
    "--disallowedTools",
    yasak,
    "--output-format",
    "stream-json",
    "--verbose",
    "--max-turns",
    EN_FAZLA_TUR,
  ];
  if (devam) args.push("--resume", devam.oturumId);
  if (tur === "serbest") args.push("--append-system-prompt", SERBEST_ON_EK);
  if (tur === "fikir" && fikir) args.push("--append-system-prompt", fikirSohbetiOnEki(fikir));
  if (tur === "proje" && fikir) args.push("--append-system-prompt", projeOnEki(fikir), "--permission-mode", "acceptEdits");

  const gunluk = fs.createWriteStream(path.join(VERI, "claude-calisma.log"), { flags: "a" });
  gunluk.write(`\n=== ${new Date().toISOString()} görev #${id} (${tur}, ${tetikleyen}) ===\n`);

  let p: ChildProcess;
  try {
    p = spawn(exe.endsWith(".js") ? process.execPath : exe, args, { cwd: calismaKlasoru, env: temizOrtam(), stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  } catch (e) {
    bitir(id, "hata", null, `Claude başlatılamadı: ${e instanceof Error ? e.message : String(e)}`);
    gunluk.end();
    return { durum: "basladi", id };
  }
  surecler.set(id, p);
  if (p.pid) db.prepare("UPDATE claude_gorevleri SET pid = ? WHERE id = ?").run(p.pid, id);

  let sonMetin = "";
  let bitti = false;
  /** Proje yanıtlarından aşama işaretini ayıklar (ve aşamayı kaydeder). */
  const temizle = (metin: string) => {
    if (tur !== "proje" || !fikir || !metin) return metin;
    const a = asamaAyikla(metin);
    if (a.asama) db.prepare("UPDATE fikirler SET proje_asama = ? WHERE id = ?").run(a.asama, fikir.id);
    return a.metin;
  };
  let tampon = "";
  let hataCiktisi = "";
  const sure = setTimeout(() => {
    bitti = true;
    bitir(id, "hata", temizle(sonMetin) || null, "30 dakikayı aştığı için durduruldu.");
    surecAgaciniKapat(p);
  }, UST_SURE_MS);
  sure.unref?.();

  const satirIsle = (satir: string) => {
    let j: Record<string, unknown>;
    try {
      j = JSON.parse(satir);
    } catch {
      return;
    }
    if (j.type === "system" && j.subtype === "init") {
      // Güvenlik: abonelikle çalıştığı kesin değilse (apiKeySource "none" değilse ya da hiç bildirilmediyse) hemen durdur,
      // Claude'u kilitle ve otomatik çalıştırmayı kapat ki aynı risk tekrar tekrar denenmesin.
      if (j.apiKeySource !== "none") {
        bitti = true;
        surecAgaciniKapat(p);
        const neden = `Claude abonelik yerine API anahtarıyla (ücretli) başlamaya çalıştı (kaynak: ${String(j.apiKeySource ?? "bilinmiyor")}); ücret oluşmaması için durduruldu.`;
        bitir(id, "hata", null, neden);
        ucretKilidiKoy(kid, neden);
        return;
      }
      if (typeof j.session_id === "string")
        db.prepare("UPDATE claude_gorevleri SET oturum_id = ? WHERE id = ?").run(j.session_id, id);
      etkinlikYaz(id, "Bağlandı");
    } else if (j.type === "assistant") {
      const icerik = (j.message as { content?: { type: string; text?: string; name?: string; input?: Record<string, unknown> }[] })?.content ?? [];
      for (const c of icerik) {
        if (c.type === "tool_use" && c.name) etkinlikYaz(id, aracEtiketi(c.name, c.input));
        else if (c.type === "text" && c.text?.trim()) sonMetin = c.text.trim();
      }
    } else if (j.type === "result") {
      bitti = true;
      const sonuc = temizle(typeof j.result === "string" && j.result.trim() ? j.result.trim() : sonMetin);
      if (j.is_error || j.subtype !== "success") {
        const neden =
          j.subtype === "error_max_turns"
            ? "Adım sınırına ulaştı; kalan işler sırada bekliyor."
            : sonuc || "Claude hata verdi.";
        bitir(id, "hata", sonuc || null, neden);
      } else {
        bitir(id, "tamam", sonuc || "Tamamlandı.", null);
      }
    }
  };

  p.stdout?.setEncoding("utf8");
  p.stdout?.on("data", (parca: string) => {
    gunluk.write(parca);
    tampon += parca;
    let i: number;
    while ((i = tampon.indexOf("\n")) >= 0) {
      const satir = tampon.slice(0, i).trim();
      tampon = tampon.slice(i + 1);
      if (satir) satirIsle(satir);
    }
  });
  p.stderr?.setEncoding("utf8");
  p.stderr?.on("data", (parca: string) => {
    gunluk.write(parca);
    hataCiktisi = (hataCiktisi + parca).slice(-600);
  });
  const kapat = (kod: number | null, e?: Error) => {
    clearTimeout(sure);
    surecler.delete(id);
    if (tampon.trim()) satirIsle(tampon.trim());
    if (!bitti) {
      const mesaj = e
        ? `Claude başlatılamadı: ${e.message}`
        : /log ?in|login|auth/i.test(hataCiktisi)
          ? "Claude oturumu açık değil. Claude uygulamasında oturum açıp tekrar dene."
          : /limit|usage/i.test(hataCiktisi + sonMetin)
            ? "Claude kullanım hakkı doldu. Hak yenilenince tekrar dene."
            : `Claude beklenmedik şekilde kapandı (kod ${kod ?? "?"}). ${hataCiktisi.trim().slice(-200)}`.trim();
      bitir(id, "hata", temizle(sonMetin) || null, mesaj);
    }
    gunluk.end(`\n=== bitti (kod ${kod}) ===\n`);
  };
  p.on("error", (e) => kapat(null, e));
  p.on("close", (kod) => kapat(kod));

  return { durum: "basladi", id };
}

/** Çalışan görevi durdurur. */
export function claudeDurdur(kid: number): boolean {
  const g = calisanGorev(kid);
  if (!g) return false;
  const p = surecler.get(g.id);
  bitir(g.id, "durduruldu", null, "Sen durdurdun.");
  if (p) surecAgaciniKapat(p);
  else if (g.pid && claudeSureciMi(g.pid)) {
    // Sunucunun başka bir parçası başlatmışsa süreç numarasıyla kapat (yalnızca hâlâ bir Claude süreciyse).
    if (process.platform === "win32") execFile("taskkill", ["/PID", String(g.pid), "/T", "/F"], () => {});
    else
      try {
        process.kill(g.pid, "SIGTERM");
      } catch {
        // zaten kapanmış
      }
  }
  return true;
}

/** Otomatik çalıştırma sınırları: abonelik hakkı boşa harcanmasın, döngüye girilmesin. */
const OTOMATIK_GUNLUK_SINIR = 12;
const OTOMATIK_ARDISIK_HATA_SINIRI = 3;
const OTOMATIK_ARA_DK = 15;

/**
 * Zamanlayıcıdan çağrılır: "otomatik" açık olan kullanıcılar için açık iş varsa Claude'u başlatır.
 * - Son çalışmadan sonra en az 15 dk beklenir; art arda hata varsa bekleme her seferinde ikiye katlanır.
 * - Art arda 3 hata ya da kullanım hakkı dolduysa otomatik çalıştırma kapatılır (kullanıcı Ayarlar'dan açar).
 * - Günde en fazla 12 otomatik çalışma.
 */
export function otomatikCalistir(): void {
  const kullanicilar = db
    .prepare("SELECT kullanici_id AS id FROM ayarlar WHERE anahtar = 'claude_otomatik' AND deger = '1'")
    .all() as { id: number }[];
  for (const { id: kid } of kullanicilar) {
    const son = db
      .prepare(
        "SELECT durum, hata, baslangic FROM claude_gorevleri WHERE kullanici_id = ? AND tetikleyen = 'otomatik' ORDER BY id DESC LIMIT ?",
      )
      .all(kid, OTOMATIK_ARDISIK_HATA_SINIRI) as { durum: string; hata: string | null; baslangic: string }[];
    let ardisikHata = 0;
    for (const g of son) {
      if (g.durum !== "hata") break;
      ardisikHata++;
    }
    if (son[0]?.durum === "hata" && /kullanım hakkı|limit/i.test(son[0].hata ?? "")) {
      ayarYaz(kid, "claude_otomatik", "0");
      ayarYaz(kid, "claude_otomatik_neden", "Claude kullanım hakkı dolduğu için otomatik çalıştırma kapatıldı.");
      continue;
    }
    if (ardisikHata >= OTOMATIK_ARDISIK_HATA_SINIRI) {
      ayarYaz(kid, "claude_otomatik", "0");
      ayarYaz(kid, "claude_otomatik_neden", `Otomatik çalışmalar art arda ${ardisikHata} kez hata verdiği için otomatik çalıştırma kapatıldı.`);
      continue;
    }
    const beklemeDk = OTOMATIK_ARA_DK * 2 ** ardisikHata;
    if (son[0] && Date.now() - sqlZamanMs(son[0].baslangic) < beklemeDk * 60_000) continue;
    const bugun = db
      .prepare(
        "SELECT COUNT(*) AS n FROM claude_gorevleri WHERE kullanici_id = ? AND tetikleyen = 'otomatik' AND baslangic > datetime('now', '-1 day')",
      )
      .get(kid) as { n: number };
    if (bugun.n >= OTOMATIK_GUNLUK_SINIR) continue;
    claudeBaslat(kid, "isler", null, "otomatik");
  }
}
