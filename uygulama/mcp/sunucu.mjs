#!/usr/bin/env node
// Fikir Atölyesi MCP sunucusu (stdio).
// Claude oturumları (Claude Code, Claude Desktop) bu sunucu üzerinden fikirleri okur, günceller ve
// iş sırasındaki (is_kuyrugu) agent işlerini alıp sonuçlarını yazar. Hiçbir ücretli API çağrısı yapmaz.
//
// Bağımsız Node ESM betiğidir: Next.js'e ve "@/..." takma adlarına bağlı değildir.
// Ortam değişkenleri:
//   FIKIR_DB         veritabanı dosyasının yolu (yoksa $VERI_KLASORU/fikir-atolyesi.db, o da yoksa ../veri/fikir-atolyesi.db)
//   FIKIR_KULLANICI  kullanıcı adı (yoksa ilk kullanıcı)
//
// ÖNEMLİ: stdout MCP protokolüne aittir; günlükler yalnızca stderr'e yazılır.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";
import {
  BAGLANTI_AYARLARI,
  ETKIN_DURUM_SQL,
  IS_TURU_AD,
  semaKur,
  isKuyrugunaEkle,
} from "./sema.mjs";

// ---------------------------------------------------------------------------
// Yollar
// ---------------------------------------------------------------------------

const MCP_KLASORU = path.dirname(fileURLToPath(import.meta.url));
const UYGULAMA = path.resolve(MCP_KLASORU, "..");
const DB_YOLU = process.env.FIKIR_DB?.trim()
  ? path.resolve(process.env.FIKIR_DB.trim())
  : path.join(process.env.VERI_KLASORU?.trim() || path.join(UYGULAMA, "veri"), "fikir-atolyesi.db");
const GEREKSINIMLER = path.resolve(UYGULAMA, "..", "GEREKSINIMLER.md");
const TASARIM = path.join(UYGULAMA, "docs", "TASARIM.md");

// ---------------------------------------------------------------------------
// Sabitler (src/lib/durumlar.ts ve agent-tanimlari.ts ile aynı)
// ---------------------------------------------------------------------------

const DURUMLAR = [
  { id: "fikir", ad: "Ham fikir" },
  { id: "deger", ad: "Değerlendiriliyor" },
  { id: "aktif", ad: "Devam ediyor" },
  { id: "bekle", ad: "Beklemede" },
  { id: "tamam", ad: "Tamamlandı" },
  { id: "iptal", ad: "İptal edildi" },
];
const DURUM_IDLERI = /** @type {[string, ...string[]]} */ (DURUMLAR.map((d) => d.id));
const durumAd = (id) => DURUMLAR.find((d) => d.id === id)?.ad ?? id;
const AGENT_AD = { kontrol: "Kontrol", pazar: "Pazar Araştırma", sistem: "Sistem Geliştirme" };
const ALAN_AD = { arayuz: "Arayüz (Frontend)", "arka-yuz": "Arka yüz (Backend)", genel: "Genel" };

// ---------------------------------------------------------------------------
// Veritabanı
// ---------------------------------------------------------------------------

/** Kullanıcıya gösterilecek, Türkçe hata. */
class AracHatasi extends Error {}

const KURULUM_GEREKLI = "Önce sistemi açıp hesabını kur (Fikir Atölyesi'ni başlat, ilk hesabı oluştur), sonra yeniden dene.";

/** @type {DatabaseSync | null} */
let baglanti = null;

function veritabani() {
  if (baglanti) return baglanti;
  if (!fs.existsSync(DB_YOLU))
    throw new AracHatasi(`Fikir Atölyesi veritabanı bulunamadı: ${DB_YOLU}. ${KURULUM_GEREKLI}`);
  const db = new DatabaseSync(DB_YOLU);
  try {
    // WAL + busy_timeout: Next sunucusu aynı dosyaya aynı anda yazabilir.
    db.exec(BAGLANTI_AYARLARI);
    const tablo = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'kullanicilar'").get();
    if (!tablo) throw new AracHatasi(`Veritabanı henüz kurulmamış (${DB_YOLU}). ${KURULUM_GEREKLI}`);
    // Şema sistem tarafından kurulmuş; yalnızca eksik yeni tablolar (ör. is_kuyrugu) eklenir.
    // Tüm ifadeler IF NOT EXISTS; şema src/lib/db.ts ile ortak (mcp/sema.mjs).
    semaKur(db);
  } catch (e) {
    db.close();
    throw e;
  }
  baglanti = db;
  return db;
}

/** @returns {{ db: DatabaseSync; kid: number; ad: string }} */
function baglam() {
  const db = veritabani();
  const ad = process.env.FIKIR_KULLANICI?.trim();
  const k = ad
    ? db.prepare("SELECT id, ad FROM kullanicilar WHERE kullanici_adi = ?").get(ad)
    : db.prepare("SELECT id, ad FROM kullanicilar ORDER BY id LIMIT 1").get();
  if (!k) {
    if (ad) throw new AracHatasi(`"${ad}" adlı kullanıcı bulunamadı (FIKIR_KULLANICI). Kullanıcı adını kontrol et.`);
    throw new AracHatasi(`Sistemde henüz kullanıcı yok. ${KURULUM_GEREKLI}`);
  }
  return { db, kid: Number(k.id), ad: String(k.ad) };
}

/** Birden çok yazmayı tek işlemde yapar. */
function islem(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function sonErisimYaz(db, kid) {
  db.prepare(
    `INSERT INTO ayarlar (kullanici_id, anahtar, deger) VALUES (?, 'mcp_son_erisim', datetime('now'))
     ON CONFLICT(kullanici_id, anahtar) DO UPDATE SET deger = excluded.deger`,
  ).run(kid);
}

/** Geçmişe yazar ve fikrin güncelleme zamanı ile son güncelleyenini yeniler. */
function kaydet(db, fikirId, mesaj, kaynak) {
  db.prepare("INSERT INTO gecmis (fikir_id, kaynak, mesaj) VALUES (?, ?, ?)").run(fikirId, kaynak, mesaj);
  db.prepare("UPDATE fikirler SET guncelleme = datetime('now'), son_guncelleyen = ? WHERE id = ?").run(
    kaynak,
    fikirId,
  );
}

const FIKIR_SECIM = `
  SELECT f.*,
    (SELECT COUNT(*) FROM adimlar a WHERE a.fikir_id = f.id) AS adim_toplam,
    (SELECT COUNT(*) FROM adimlar a WHERE a.fikir_id = f.id AND a.bitti = 1) AS adim_biten
  FROM fikirler f`;

const ilerleme = (f) =>
  f.ilerleme_manuel ?? (f.adim_toplam ? Math.round((f.adim_biten / f.adim_toplam) * 100) : 0);

function fikirBul(db, kid, id) {
  const f = db.prepare(`${FIKIR_SECIM} WHERE f.kullanici_id = ? AND f.id = ?`).get(kid, id);
  if (!f) throw new AracHatasi(`${id} numaralı fikir bulunamadı. Doğru id için fikirleri_listele aracını kullan.`);
  return f;
}

function fikirOzeti(f) {
  return {
    id: f.id,
    baslik: f.baslik,
    durum: f.durum,
    durum_ad: durumAd(f.durum),
    ilerleme: ilerleme(f),
    ilerleme_elle: f.ilerleme_manuel != null,
    etiketler: f.etiketler,
    klasor_yolu: f.klasor_yolu,
    guncelleme: f.guncelleme,
    son_guncelleyen: f.son_guncelleyen,
  };
}

const jsonDizi = (s) => {
  try {
    const v = JSON.parse(s ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

function sonArastirma(db, fikirId) {
  const a = db
    .prepare("SELECT * FROM arastirmalar WHERE fikir_id = ? AND durum = 'tamam' ORDER BY id DESC LIMIT 1")
    .get(fikirId);
  if (!a) return null;
  return {
    id: a.id,
    bitis: a.bitis,
    ozet: a.ozet,
    risk_puani: a.risk_puani,
    pazar_yerleri: jsonDizi(a.pazar_yerleri),
    rakipler: jsonDizi(a.rakipler),
    riskler: jsonDizi(a.riskler),
    ozellikler: jsonDizi(a.ozellikler),
    kaynaklar: jsonDizi(a.kaynaklar),
  };
}

const IS_SECIM = `
  SELECT k.id, k.agent, k.tur, k.fikir_id, f.baslik AS fikir_baslik, k.tetikleyen,
         ${ETKIN_DURUM_SQL} AS durum, k.olusturma, k.alinma, k.bitis, k.sonuc
  FROM is_kuyrugu k LEFT JOIN fikirler f ON f.id = k.fikir_id`;

function acikIsler(db, kid, fikirId) {
  return fikirId == null
    ? db.prepare(`${IS_SECIM} WHERE k.kullanici_id = ? AND k.durum IN ('bekliyor','alindi') ORDER BY k.id`).all(kid)
    : db
        .prepare(`${IS_SECIM} WHERE k.kullanici_id = ? AND k.fikir_id = ? AND k.durum IN ('bekliyor','alindi') ORDER BY k.id`)
        .all(kid, fikirId);
}

function isBul(db, kid, isId) {
  const i = db.prepare(`${IS_SECIM} WHERE k.kullanici_id = ? AND k.id = ?`).get(kid, isId);
  if (!i) throw new AracHatasi(`${isId} numaralı iş bulunamadı. Açık işler için bekleyen_isler aracını kullan.`);
  return i;
}

function acikIsBul(db, kid, isId) {
  const i = isBul(db, kid, isId);
  if (i.durum !== "bekliyor" && i.durum !== "alindi")
    throw new AracHatasi(`${isId} numaralı iş açık değil (durum: ${i.durum}).`);
  return i;
}

/** Fikrin tüm bağlamı: bilgiler, adımlar, son araştırma, bekleyen öneriler, son 15 geçmiş, açık işler. */
function fikirBaglami(db, kid, fikirId) {
  const f = fikirBul(db, kid, fikirId);
  return {
    ...fikirOzeti(f),
    aciklama: f.aciklama,
    iptal_nedeni: f.iptal_nedeni,
    olusturma: f.olusturma,
    adimlar: db
      .prepare("SELECT id, metin, bitti, kaynak FROM adimlar WHERE fikir_id = ? ORDER BY sira, id")
      .all(f.id)
      .map((a) => ({ id: a.id, metin: a.metin, bitti: !!a.bitti, kaynak: a.kaynak })),
    son_arastirma: sonArastirma(db, f.id),
    bekleyen_oneriler: db
      .prepare(
        "SELECT id, agent, tur, baslik, metin, olusturma FROM oneriler WHERE kullanici_id = ? AND fikir_id = ? AND durum = 'bekliyor' ORDER BY id DESC",
      )
      .all(kid, f.id),
    son_gecmis: db
      .prepare("SELECT kaynak, mesaj, zaman FROM gecmis WHERE fikir_id = ? ORDER BY id DESC LIMIT 15")
      .all(f.id),
    acik_isler: acikIsler(db, kid, f.id),
  };
}

/** Yol karşılaştırması için normalleştirir (Windows'ta büyük/küçük harf duyarsız). */
function yolNormal(p) {
  let s = path.resolve(String(p).trim()).normalize("NFC").replace(/[\\/]+$/, "");
  if (process.platform === "win32") s = s.toLowerCase();
  return s;
}

/** Yalnızca http(s) adresleri; değilse undefined. */
const gecerliUrl = (u) => {
  const t = (u ?? "").trim();
  return /^https?:\/\//i.test(t) ? t : undefined;
};
const bosIseYok = (s) => {
  const t = (s ?? "").trim();
  return t ? t : undefined;
};

/** src/app altındaki sayfa yolları (sistem önerisi bağlamı). */
function sayfaListesi() {
  const kok = path.join(UYGULAMA, "src", "app");
  const yollar = [];
  const gez = (klasor, parcalar) => {
    let girdiler;
    try {
      girdiler = fs.readdirSync(klasor, { withFileTypes: true });
    } catch {
      return;
    }
    for (const g of girdiler) {
      if (g.isDirectory()) {
        if (g.name.startsWith("_") || g.name === "api" || g.name === "actions") continue;
        const grup = g.name.startsWith("(") && g.name.endsWith(")");
        gez(path.join(klasor, g.name), grup ? parcalar : [...parcalar, g.name]);
      } else if (/^page\.(tsx|ts|jsx|js)$/.test(g.name)) {
        yollar.push("/" + parcalar.join("/"));
      }
    }
  };
  gez(kok, []);
  return yollar.sort();
}

// ---------------------------------------------------------------------------
// İş talimatları (is_al dönüşü)
// ---------------------------------------------------------------------------

function arastirmaTalimati(is, fikir) {
  return `# Görev: Pazar araştırması (iş #${is.id}, fikir #${fikir.id} “${fikir.baslik}”)

Sen artık Fikir Atölyesi'nin Pazar Araştırma agent'ısın. Kullanıcının iş fikrini GERÇEK pazar verisiyle değerlendir.

## Çalışma biçimi
1. Fikri yorumla ve bu fikrin hangi pazar yerlerinde yaşadığına KENDİN karar ver: web siteleri, e-ticaret platformları, uygulama mağazaları, SaaS dizinleri, sektöre özel platformlar ya da fiziksel pazarlar. Her seçimin nedenini yaz. Fikir Türkiye pazarına uygunsa Türk pazar yerlerini mutlaka değerlendir; fikir küreselse küresel pazar yerlerine de bak.
2. Web araması (WebSearch / WebFetch) ile bu pazar yerlerinde gerçek rakipleri bul. Her rakip için adını, adresini, güncel fiyatını ve fiyat modelini (abonelik, tek seferlik, komisyon, ücretsiz+premium vb.), güçlü ve zayıf yanlarını çıkar.
3. Fiyatları ASLA tahmin etme ya da uydurma. Bir kaynakta açıkça görmediğin fiyat için "bulunamadı" yaz.
4. Pazara girişteki riskleri çıkar (rekabet, yasal düzenleme, maliyet, talep, teknik, mevsimsellik vb.); her birine 1 (düşük) – 5 (çok yüksek) seviye ver. Fikrin genel risk puanını 0 (çok düşük) – 100 (çok yüksek) arası tam sayı olarak hesapla.
5. Rakiplerin çoğunda bulunan ve bu fikirde kesin olması gereken özellikleri, hangi rakiplerde olduğuyla birlikte listele. Öncelik: "sart" (olmazsa olmaz), "onemli", "iyi" (olsa iyi olur).
6. Her iddia için kaynak URL ver; yalnızca gerçekten açtığın/gördüğün http(s) adreslerini yaz.

Kurallar: Uydurma veri yok. Tüm metinler Türkçe. Bu görevde projenin kodunu değiştirme.

## Bitirince (sırasıyla)
1. \`arastirma_kaydet\` → is_id=${is.id}, fikir_id=${fikir.id}, ozet (3-6 cümle genel değerlendirme), risk_puani, pazar_yerleri, rakipler, riskler, ozellikler, kaynaklar.
2. \`oneri_ekle\` ile bu araştırmaya dayanan 2-4 somut öneri → is_id=${is.id}; tur: "adim" (plana eklenecek yapılacak iş; başlık doğrudan iş cümlesi), "karar", "risk" ya da "firsat"; metin: 1-3 cümle gerekçe.
3. \`is_tamamla\` → is_id=${is.id}, sonuc: tek cümlelik kısa özet (ör. "5 rakip incelendi, risk puanı 62/100, 3 öneri bırakıldı").`;
}

function fikirOnerisiTalimati(is, fikir) {
  return `# Görev: Sıradaki adım ve karar önerileri (iş #${is.id}, fikir #${fikir.id} “${fikir.baslik}”)

Sen artık Fikir Atölyesi'nin Kontrol (orkestratör) agent'ısın. Kullanıcının bu iş fikrini planlamasına ve takip etmesine yardım edersin; bu görevde projenin kodunu yazmazsın.
Aşağıdaki bağlama (durum, yapılacaklar, son geçmiş, son pazar araştırması, bekleyen öneriler) bakarak kullanıcının şu an atması gereken en mantıklı 2-5 adımı ya da vermesi gereken kararları belirle.
- tur: "adim" (plana eklenecek somut yapılacak iş; başlık doğrudan iş cümlesi olsun, ör. "Rakip fiyatlarıyla karşılaştırma tablosu hazırla"), "karar" (kullanıcının vermesi gereken karar), "risk" (dikkat edilmesi gereken risk), "firsat" (fırsat).
- Zaten listede olan adımları ya da bekleyen önerileri tekrar etme.
- Fikir iptal edildiyse ya da tamamlandıysa buna uygun, kısa öneriler ver.
- metin: 1-3 cümlelik gerekçe ve nasıl yapılacağı. Tüm metinler Türkçe.

## Bitirince
1. Her öneri için \`oneri_ekle\` → is_id=${is.id}, tur, baslik, metin (2-5 öneri).
2. \`is_tamamla\` → is_id=${is.id}, sonuc: kısa özet (ör. "4 öneri hazırlandı").`;
}

function sistemOnerisiTalimati(is, db, kid) {
  const onceki = db
    .prepare("SELECT baslik, durum FROM oneriler WHERE kullanici_id = ? AND tur = 'sistem' ORDER BY id DESC LIMIT 40")
    .all(kid);
  return `# Görev: Sistem iyileştirme önerileri (iş #${is.id})

Sen artık Fikir Atölyesi'nin Sistem Geliştirme agent'ısın. Kod YAZMAZSIN; inceler ve önerirsin.
Fikir Atölyesi, kullanıcının iş fikirlerini kaydettiği, takip ettiği ve agent'ların fikirleri araştırdığı, yerelde çalışan Türkçe bir web uygulamasıdır (Next.js, SQLite).

## İncele
- Gereksinimler: ${GEREKSINIMLER}
- Tasarım belgesi: ${TASARIM}
- Uygulama kodu: ${UYGULAMA} (sayfalar src/app altında, arka yüz src/lib altında)
- Mevcut sayfalar: ${sayfaListesi().join(", ") || "(bulunamadı)"}

Görevin sistemin kendisini geliştirmek için 3-6 somut iyileştirme önerisi çıkarmaktır:
- Gereksinimlerde olup henüz sayfası ya da özelliği görünmeyen eksikler,
- Tasarım diline uymayan yerler, kullanılabilirlik sorunları ve hatalar,
- Arka yüzde güvenilirlik, veri ya da agent iş birliği iyileştirmeleri.
Daha önce yapılmış önerileri tekrar etme:
${onceki.map((o) => `- ${o.baslik} [${o.durum}]`).join("\n") || "(henüz yok)"}

## Bitirince
1. Her öneri için \`oneri_ekle\` → is_id=${is.id}, tur="sistem", baslik (kısa), metin: "<Alan>: ne, neden, hangi dosya/sayfa, öncelik (yüksek/orta/düşük)". Alan: "${ALAN_AD.arayuz}", "${ALAN_AD["arka-yuz"]}" ya da "${ALAN_AD.genel}".
2. \`is_tamamla\` → is_id=${is.id}, sonuc: kısa özet (ör. "5 sistem önerisi hazırlandı").
Tüm metinler Türkçe.`;
}

// ---------------------------------------------------------------------------
// Sunucu ve araç kaydı
// ---------------------------------------------------------------------------

const sunucu = new McpServer(
  { name: "fikir-atolyesi", version: "1.0.0" },
  {
    instructions: `Fikir Atölyesi: kullanıcının iş fikirlerini, yapılacaklarını, pazar araştırmalarını ve agent önerilerini tutan yerel sistem.
- Bir proje klasöründe çalışıyorsan önce klasorden_fikir_bul ile o klasöre bağlı fikri bul; yaptığın işleri adim_guncelle / adim_ekle / not_ekle ile kaydet.
- Agent işleri iş sırasında bekler: bekleyen_isler → is_al (talimatı ve bağlamı verir) → işi yap → sonucu yaz (arastirma_kaydet / oneri_ekle) → is_tamamla.
- Fikir Atölyesi'nin kendi kodunda çalışıyorsan kabul_edilen_sistem_onerileri ile kullanıcının onayladığı iyileştirmeleri gör; birini uygulayınca sistem_onerisi_uygulandi ile işaretle.
- Her yazma kullanıcının geçmişinde görünür; uydurma veri yazma. Tüm metinler Türkçe.`,
  },
);

const metinSonucu = (v) => ({
  content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }],
});

/**
 * Aracı kaydeder. Her çağrıda veritabanı ve kullanıcı çözülür, `ayarlar.mcp_son_erisim` yazılır,
 * hatalar Türkçe `isError` sonucu olarak döner.
 */
function arac(ad, aciklama, girdi, isle, okumaOnly = false) {
  sunucu.registerTool(
    ad,
    { description: aciklama, inputSchema: girdi, annotations: { readOnlyHint: okumaOnly } },
    async (args) => {
      let b = null;
      try {
        b = baglam();
        return metinSonucu(isle(args ?? {}, b));
      } catch (e) {
        if (!(e instanceof AracHatasi)) console.error(`[fikir-atolyesi-mcp] ${ad}:`, e);
        const mesaj = e instanceof AracHatasi ? e.message : `Beklenmeyen hata: ${e instanceof Error ? e.message : String(e)}`;
        return { isError: true, content: [{ type: "text", text: mesaj }] };
      } finally {
        if (b) {
          try {
            sonErisimYaz(b.db, b.kid);
          } catch {
            /* yazılamazsa önemli değil */
          }
        }
      }
    },
  );
}

const id = (aciklama) => z.number().int().positive().describe(aciklama);
const metin = (aciklama) => z.string().trim().min(1).describe(aciklama);

// --- Okuma --------------------------------------------------------------------

arac(
  "fikirleri_listele",
  "Kullanıcının Fikir Atölyesi'ndeki fikirlerini listeler (id, başlık, durum, ilerleme, etiketler, bağlı klasör, açık iş ve bekleyen öneri sayısı). Hangi fikirlerin olduğunu görmek ya da bir fikrin id'sini bulmak için kullan. Ayrıntı için fikir_getir'i çağır.",
  {
    durum: z
      .enum(DURUM_IDLERI)
      .optional()
      .describe("Yalnızca bu durumdaki fikirler: fikir=Ham fikir, deger=Değerlendiriliyor, aktif=Devam ediyor, bekle=Beklemede, tamam=Tamamlandı, iptal=İptal edildi. Boşsa hepsi."),
  },
  ({ durum }, { db, kid }) => {
    const satirlar = durum
      ? db.prepare(`${FIKIR_SECIM} WHERE f.kullanici_id = ? AND f.durum = ? ORDER BY f.guncelleme DESC`).all(kid, durum)
      : db.prepare(`${FIKIR_SECIM} WHERE f.kullanici_id = ? ORDER BY f.guncelleme DESC`).all(kid);
    const sayi = (sql, fid) => Number(db.prepare(sql).get(fid).n);
    return {
      toplam: satirlar.length,
      fikirler: satirlar.map((f) => ({
        ...fikirOzeti(f),
        acik_is: sayi("SELECT COUNT(*) AS n FROM is_kuyrugu WHERE fikir_id = ? AND durum IN ('bekliyor','alindi')", f.id),
        bekleyen_oneri: sayi("SELECT COUNT(*) AS n FROM oneriler WHERE fikir_id = ? AND durum = 'bekliyor'", f.id),
      })),
    };
  },
  true,
);

arac(
  "fikir_getir",
  "Bir fikrin tüm ayrıntısını getirir: açıklama, durum, ilerleme, yapılacaklar (adımlar), son pazar araştırması, bekleyen öneriler, son 15 geçmiş kaydı ve açık işler. Bir fikir üzerinde çalışmaya başlamadan önce bağlamı anlamak için çağır.",
  { id: id("Fikrin id'si (fikirleri_listele ya da klasorden_fikir_bul ile bulunur).") },
  ({ id: fid }, { db, kid }) => fikirBaglami(db, kid, fid),
  true,
);

arac(
  "klasorden_fikir_bul",
  "Bir proje klasöründe çalışırken bu klasöre bağlı fikri bulmak için önce bunu çağır (genellikle çalışma dizinini ver). Klasörün kendisi ya da üst klasörlerinden birine bağlı fikri döndürür; bulunamazsa fikir_ekle ya da fikir_guncelle (klasor_yolu) ile bağlantı kurulabilir.",
  { klasor_yolu: metin("Mutlak klasör yolu, ör. C:\\Projeler\\uygulamam (genellikle mevcut çalışma dizini).") },
  ({ klasor_yolu }, { db, kid }) => {
    const hedef = yolNormal(klasor_yolu);
    const bagli = db
      .prepare(`${FIKIR_SECIM} WHERE f.kullanici_id = ? AND f.klasor_yolu IS NOT NULL AND TRIM(f.klasor_yolu) <> ''`)
      .all(kid);
    const eslesen = bagli
      .map((f) => ({ f, yol: yolNormal(f.klasor_yolu) }))
      .filter(({ yol }) => hedef === yol || hedef.startsWith(yol + path.sep) || hedef.startsWith(yol + "/"))
      .sort((a, b) => b.yol.length - a.yol.length);
    if (!eslesen.length)
      return {
        bulundu: false,
        mesaj: `Bu klasöre bağlı fikir yok: ${klasor_yolu}. Mevcut bir fikre bağlamak için fikir_guncelle (klasor_yolu), yeni fikir için fikir_ekle kullan.`,
        klasoru_olan_fikirler: bagli.map((f) => ({ id: f.id, baslik: f.baslik, klasor_yolu: f.klasor_yolu })),
      };
    return {
      bulundu: true,
      fikir: fikirBaglami(db, kid, eslesen[0].f.id),
      diger_eslesmeler: eslesen.slice(1).map(({ f }) => ({ id: f.id, baslik: f.baslik, klasor_yolu: f.klasor_yolu })),
    };
  },
  true,
);

// --- Fikir yazma -------------------------------------------------------------------

arac(
  "fikir_ekle",
  "Fikir Atölyesi'ne yeni bir iş fikri ekler. Kullanıcı yeni bir fikirden bahsettiğinde ya da bir proje klasörü için henüz fikir kaydı yoksa kullan. Kontrol agent'ı gibi, fikir için pazar araştırması işini de iş sırasına ekler.",
  {
    baslik: metin("Fikrin kısa başlığı."),
    aciklama: z.string().optional().describe("Fikrin açıklaması (ne, kimin için, neden)."),
    etiketler: z.string().optional().describe("Virgülle ayrılmış etiketler, ör. \"saas, eğitim\"."),
    klasor_yolu: z.string().optional().describe("Fikrin proje klasörünün mutlak yolu (varsa)."),
  },
  ({ baslik, aciklama, etiketler, klasor_yolu }, { db, kid }) =>
    islem(db, () => {
      const r = db
        .prepare(
          "INSERT INTO fikirler (kullanici_id, baslik, aciklama, etiketler, klasor_yolu, son_guncelleyen) VALUES (?, ?, ?, ?, ?, 'claude')",
        )
        .run(kid, baslik, (aciklama ?? "").trim(), (etiketler ?? "").trim(), bosIseYok(klasor_yolu) ?? null);
      const fid = Number(r.lastInsertRowid);
      kaydet(db, fid, "Fikri ekledi", "claude");
      let arastirma = null;
      // Araştırma iş sırasına eklenir (Kontrol agent'ı davranışı); sistemde ücretli API yoktur.
      {
        const s = isKuyrugunaEkle(db, kid, "arastirma", fid, "kontrol");
        if (s.yeni) {
          db.prepare(
            `INSERT INTO agent_calismalari (kullanici_id, agent, fikir_id, durum, bitis, ozet)
             VALUES (?, 'kontrol', ?, 'tamam', datetime('now'), ?)`,
          ).run(kid, fid, "Yeni fikir için pazar araştırmasını iş sırasına ekledi; Claude oturumu MCP üzerinden yapacak.");
          kaydet(db, fid, "Pazar araştırması sıraya eklendi", "kontrol");
        }
        arastirma = { is_id: s.id };
      }
      return {
        id: fid,
        mesaj: `“${baslik}” fikri eklendi.${arastirma ? ` Pazar araştırması iş sırasına eklendi (iş #${arastirma.is_id}); istersen is_al ile hemen yapabilirsin.` : ""}`,
      };
    }),
);

arac(
  "fikir_guncelle",
  "Bir fikrin bilgilerini günceller: başlık, açıklama, etiketler, bağlı klasör, durum (iptal nedeniyle), ilerleme. Yalnızca verilen alanlar değişir. Fikrin aşaması değiştiğinde (ör. geliştirmeye başlandı → aktif, bitti → tamam) ya da projeyi bir klasöre bağlamak için kullan.",
  {
    id: id("Fikrin id'si."),
    baslik: z.string().trim().min(1).optional().describe("Yeni başlık."),
    aciklama: z.string().optional().describe("Yeni açıklama."),
    etiketler: z.string().optional().describe("Virgülle ayrılmış etiketler (tamamının yerine geçer)."),
    klasor_yolu: z.string().optional().describe("Proje klasörünün mutlak yolu; boş dize bağlantıyı kaldırır."),
    durum: z
      .enum(DURUM_IDLERI)
      .optional()
      .describe("fikir=Ham fikir, deger=Değerlendiriliyor, aktif=Devam ediyor, bekle=Beklemede, tamam=Tamamlandı, iptal=İptal edildi."),
    iptal_nedeni: z.string().optional().describe("Durum iptal ise nedeni."),
    ilerleme: z.number().int().min(0).max(100).optional().describe("İlerlemeyi elle yüzde olarak ayarlar (0-100)."),
    ilerleme_otomatik: z
      .boolean()
      .optional()
      .describe("true ise elle ayarlanan ilerleme kaldırılır; ilerleme tamamlanan adımlardan hesaplanır."),
  },
  (a, { db, kid }) =>
    islem(db, () => {
      const f = fikirBul(db, kid, a.id);
      const yapilan = [];
      const bilgi = {};
      if (a.baslik !== undefined && a.baslik !== f.baslik) bilgi.baslik = a.baslik;
      if (a.aciklama !== undefined && a.aciklama.trim() !== f.aciklama) bilgi.aciklama = a.aciklama.trim();
      if (a.etiketler !== undefined && a.etiketler.trim() !== f.etiketler) bilgi.etiketler = a.etiketler.trim();
      if (a.klasor_yolu !== undefined && (bosIseYok(a.klasor_yolu) ?? null) !== f.klasor_yolu)
        bilgi.klasor_yolu = bosIseYok(a.klasor_yolu) ?? null;
      const alanlar = Object.keys(bilgi);
      if (alanlar.length) {
        db.prepare(`UPDATE fikirler SET ${alanlar.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`).run(
          ...alanlar.map((k) => bilgi[k]),
          f.id,
        );
        const adlar = { baslik: "başlık", aciklama: "açıklama", etiketler: "etiketler", klasor_yolu: "klasör" };
        const m = `Fikir bilgilerini düzenledi (${alanlar.map((k) => adlar[k]).join(", ")})`;
        kaydet(db, f.id, m, "claude");
        yapilan.push(m);
      }
      if (a.durum !== undefined || a.iptal_nedeni !== undefined) {
        const yeni = a.durum ?? f.durum;
        const neden = bosIseYok(a.iptal_nedeni) ?? null;
        if (yeni !== f.durum) {
          db.prepare("UPDATE fikirler SET durum = ?, iptal_nedeni = ? WHERE id = ?").run(
            yeni,
            yeni === "iptal" ? neden : null,
            f.id,
          );
          const m = `Durumu ${durumAd(f.durum)} → ${durumAd(yeni)} yaptı${yeni === "iptal" && neden ? `. Neden: ${neden}` : ""}`;
          kaydet(db, f.id, m, "claude");
          yapilan.push(m);
        } else if (yeni === "iptal" && a.iptal_nedeni !== undefined) {
          db.prepare("UPDATE fikirler SET iptal_nedeni = ? WHERE id = ?").run(neden, f.id);
          kaydet(db, f.id, "İptal nedenini güncelledi", "claude");
          yapilan.push("İptal nedenini güncelledi");
        }
      }
      if (a.ilerleme_otomatik) {
        db.prepare("UPDATE fikirler SET ilerleme_manuel = NULL WHERE id = ?").run(f.id);
        kaydet(db, f.id, "İlerlemeyi adımlardan hesaplanacak şekilde ayarladı", "claude");
        yapilan.push("İlerleme otomatik");
      } else if (a.ilerleme !== undefined) {
        db.prepare("UPDATE fikirler SET ilerleme_manuel = ? WHERE id = ?").run(a.ilerleme, f.id);
        kaydet(db, f.id, `İlerlemeyi elle %${a.ilerleme} yaptı`, "claude");
        yapilan.push(`İlerleme %${a.ilerleme}`);
      }
      return {
        degisiklik: yapilan.length ? yapilan : ["Değişiklik yok (verilen alanlar zaten aynı)."],
        fikir: fikirOzeti(fikirBul(db, kid, f.id)),
      };
    }),
);

arac(
  "adim_ekle",
  "Bir fikrin yapılacaklar listesine (planına) yeni bir adım ekler. Çalışırken ortaya çıkan somut yapılacak işleri kaydetmek için kullan; adım metni doğrudan bir iş cümlesi olsun.",
  { fikir_id: id("Fikrin id'si."), metin: metin("Adım metni, ör. \"Ödeme sayfasını tamamla\".") },
  ({ fikir_id, metin: m }, { db, kid }) =>
    islem(db, () => {
      const f = fikirBul(db, kid, fikir_id);
      const s = db.prepare("SELECT COALESCE(MAX(sira), 0) + 1 AS s FROM adimlar WHERE fikir_id = ?").get(f.id).s;
      const r = db
        .prepare("INSERT INTO adimlar (fikir_id, metin, sira, kaynak) VALUES (?, ?, ?, 'claude')")
        .run(f.id, m, s);
      kaydet(db, f.id, `“${m}” adımını ekledi`, "claude");
      return { adim_id: Number(r.lastInsertRowid), mesaj: `“${m}” adımı “${f.baslik}” fikrine eklendi.` };
    }),
);

arac(
  "adim_guncelle",
  "Bir adımı tamamlandı/açık olarak işaretler ya da metnini değiştirir. Bir yapılacak işi bitirdiğinde bunu çağır ki kullanıcının ilerlemesi güncel kalsın.",
  {
    adim_id: id("Adımın id'si (fikir_getir çıktısında)."),
    bitti: z.boolean().optional().describe("true = tamamlandı, false = yeniden aç."),
    metin: z.string().trim().min(1).optional().describe("Yeni adım metni."),
  },
  ({ adim_id, bitti, metin: m }, { db, kid }) =>
    islem(db, () => {
      const a = db
        .prepare(
          "SELECT a.id, a.metin, a.bitti, a.fikir_id FROM adimlar a JOIN fikirler f ON f.id = a.fikir_id WHERE a.id = ? AND f.kullanici_id = ?",
        )
        .get(adim_id, kid);
      if (!a) throw new AracHatasi(`${adim_id} numaralı adım bulunamadı.`);
      if (bitti === undefined && m === undefined) throw new AracHatasi("Değiştirilecek bir alan ver: bitti ya da metin.");
      const yapilan = [];
      if (m !== undefined && m !== a.metin) {
        db.prepare("UPDATE adimlar SET metin = ? WHERE id = ?").run(m, a.id);
        kaydet(db, a.fikir_id, `“${a.metin}” adımını “${m}” olarak düzenledi`, "claude");
        yapilan.push("metin");
      }
      if (bitti !== undefined && Number(bitti) !== Number(a.bitti)) {
        db.prepare("UPDATE adimlar SET bitti = ? WHERE id = ?").run(bitti ? 1 : 0, a.id);
        kaydet(db, a.fikir_id, `“${m ?? a.metin}” adımını ${bitti ? "tamamladı" : "yeniden açtı"}`, "claude");
        yapilan.push(bitti ? "tamamlandı" : "yeniden açıldı");
      }
      const f = fikirBul(db, kid, a.fikir_id);
      return {
        mesaj: yapilan.length ? `Adım güncellendi: ${yapilan.join(", ")}.` : "Değişiklik yok.",
        fikir_ilerleme: ilerleme(f),
      };
    }),
);

arac(
  "not_ekle",
  "Bir fikrin geçmişine oturum notu yazar (ne yapıldı, ne karar verildi, sırada ne var). Bir çalışma oturumunun sonunda ya da önemli bir karardan sonra kısa bir özet bırakmak için kullan.",
  { fikir_id: id("Fikrin id'si."), metin: metin("Not metni (kısa ve öz, Türkçe).") },
  ({ fikir_id, metin: m }, { db, kid }) =>
    islem(db, () => {
      const f = fikirBul(db, kid, fikir_id);
      kaydet(db, f.id, `Oturum notu: ${m}`, "claude");
      return { mesaj: `Not “${f.baslik}” fikrinin geçmişine yazıldı.` };
    }),
);

// --- İş sırası -------------------------------------------------------------------

arac(
  "bekleyen_isler",
  "İş sırasındaki açık agent işlerini listeler (pazar araştırması, fikir önerisi, sistem önerisi). Kullanıcı \"bekleyen işleri yap\" dediğinde ya da oturum başında yapılacak iş var mı diye bakmak için çağır; sonra is_al ile bir işi al.",
  {},
  (_, { db, kid }) => {
    const isler = acikIsler(db, kid, null).map((i) => ({ ...i, tur_ad: IS_TURU_AD[i.tur] ?? i.tur }));
    return {
      toplam: isler.length,
      isler,
      ipucu: isler.length ? "Bir işi yapmak için is_al (is_id) çağır; talimat ve bağlam döner." : "Sırada iş yok.",
    };
  },
  true,
);

arac(
  "is_al",
  "İş sırasından bir işi alır (durumunu 'alindi' yapar) ve işi yapmak için gereken talimatı ve fikir bağlamını döndürür. is_id verilmezse en eski bekleyen iş alınır. Talimattaki adımları uygula ve sonunda is_tamamla'yı çağır.",
  { is_id: id("Alınacak işin id'si (boşsa en eski bekleyen iş).").optional() },
  ({ is_id }, { db, kid }) =>
    islem(db, () => {
      let is;
      if (is_id) is = acikIsBul(db, kid, is_id);
      else {
        is = db
          .prepare(`SELECT * FROM (${IS_SECIM} WHERE k.kullanici_id = ? AND k.durum IN ('bekliyor','alindi')) WHERE durum = 'bekliyor' ORDER BY id LIMIT 1`)
          .get(kid);
        if (!is) return { mesaj: "Sırada bekleyen iş yok." };
      }
      const uyari =
        is.durum === "alindi"
          ? `Not: Bu iş ${is.alinma} (UTC) zamanında zaten alınmıştı. Başka bir oturum üzerinde çalışmıyorsa devam et.`
          : null;
      db.prepare("UPDATE is_kuyrugu SET durum = 'alindi', alinma = datetime('now') WHERE id = ?").run(is.id);
      const ozet = {
        is_id: is.id,
        tur: is.tur,
        tur_ad: IS_TURU_AD[is.tur] ?? is.tur,
        agent: is.agent,
        agent_ad: AGENT_AD[is.agent] ?? is.agent,
        tetikleyen: is.tetikleyen,
        fikir_id: is.fikir_id,
      };
      let talimat;
      let fikir = null;
      if (is.tur === "sistem_onerisi") talimat = sistemOnerisiTalimati(is, db, kid);
      else {
        if (is.fikir_id == null) throw new AracHatasi(`İş #${is.id} bir fikre bağlı değil; yapılamaz.`);
        fikir = fikirBaglami(db, kid, is.fikir_id);
        talimat = is.tur === "arastirma" ? arastirmaTalimati(is, fikir) : fikirOnerisiTalimati(is, fikir);
      }
      return [
        uyari,
        talimat,
        `## İş\n${JSON.stringify(ozet, null, 2)}`,
        fikir ? `## Fikir bağlamı\n${JSON.stringify(fikir, null, 2)}` : null,
      ]
        .filter(Boolean)
        .join("\n\n");
    }),
);

const PazarYeriSemasi = z.object({
  ad: metin("Pazar yerinin adı."),
  tur: metin("Türü, ör. e-ticaret platformu, uygulama mağazası, SaaS dizini."),
  neden: metin("Bu pazar yerini neden seçtin."),
  url: z.string().optional().describe("http(s) adresi (varsa)."),
});
const RakipSemasi = z.object({
  ad: metin("Rakibin adı."),
  url: z.string().optional().describe("http(s) adresi."),
  fiyat: z.string().describe("Kaynakta görülen güncel fiyat; görülmediyse \"bulunamadı\"."),
  fiyatModeli: z.string().optional().describe("abonelik, tek seferlik, komisyon, ücretsiz+premium vb."),
  guclu: z.string().optional().describe("Güçlü yanları."),
  zayif: z.string().optional().describe("Zayıf yanları."),
});
const RiskSemasi = z.object({
  baslik: metin("Risk başlığı."),
  seviye: z.number().int().min(1).max(5).describe("1 (düşük) – 5 (çok yüksek)."),
  aciklama: z.string().describe("Açıklama."),
});
const OzellikSemasi = z.object({
  ad: metin("Özellik adı."),
  neden: z.string().describe("Neden gerekli."),
  rakipler: z.array(z.string()).default([]).describe("Bu özelliğin bulunduğu rakiplerin adları."),
  oncelik: z.enum(["sart", "onemli", "iyi"]).describe("sart = olmazsa olmaz, onemli, iyi = olsa iyi olur."),
});
const KaynakSemasi = z.object({
  baslik: z.string().describe("Kaynağın başlığı."),
  url: z.string().describe("http(s) adresi; diğerleri kaydedilmez."),
});

arac(
  "arastirma_kaydet",
  "Tamamlanmış bir pazar araştırmasını fikre kaydeder (Pazar Araştırma agent'ı adına). Bir 'arastirma' işini yaptıktan sonra çağır; ardından 2-4 oneri_ekle ve is_tamamla. Yalnızca gerçekten bulduğun, kaynağı olan veriyi yaz; görmediğin fiyat için \"bulunamadı\".",
  {
    is_id: id("Bu araştırmanın ait olduğu iş (is_al ile aldığın).").optional(),
    fikir_id: id("Fikrin id'si."),
    ozet: metin("3-6 cümlelik genel değerlendirme."),
    risk_puani: z.number().int().min(0).max(100).describe("Genel pazar riski: 0 (çok düşük) – 100 (çok yüksek)."),
    pazar_yerleri: z.array(PazarYeriSemasi).describe("İncelenen pazar yerleri ve seçilme nedenleri."),
    rakipler: z.array(RakipSemasi).describe("Rakipler ve fiyatları."),
    riskler: z.array(RiskSemasi).describe("Riskler, 1-5 seviyeli."),
    ozellikler: z.array(OzellikSemasi).describe("Olmazsa olmaz / önemli / iyi özellikler."),
    kaynaklar: z.array(KaynakSemasi).describe("Kullanılan kaynaklar (yalnızca http(s))."),
  },
  (a, { db, kid }) =>
    islem(db, () => {
      const f = fikirBul(db, kid, a.fikir_id);
      let is = null;
      if (a.is_id) {
        is = acikIsBul(db, kid, a.is_id);
        if (is.tur !== "arastirma") throw new AracHatasi(`İş #${is.id} bir pazar araştırması işi değil (${is.tur}).`);
        if (is.fikir_id !== f.id) throw new AracHatasi(`İş #${is.id} başka bir fikre ait (fikir #${is.fikir_id}).`);
      }
      const pazarYerleri = a.pazar_yerleri.map((p) => ({ ad: p.ad, tur: p.tur, neden: p.neden, url: gecerliUrl(p.url) }));
      const rakipler = a.rakipler.map((r) => ({
        ad: r.ad,
        url: gecerliUrl(r.url),
        fiyat: bosIseYok(r.fiyat) ?? "bulunamadı",
        fiyatModeli: bosIseYok(r.fiyatModeli),
        guclu: bosIseYok(r.guclu),
        zayif: bosIseYok(r.zayif),
      }));
      const riskler = a.riskler.map((r) => ({ baslik: r.baslik, seviye: r.seviye, aciklama: r.aciklama.trim() }));
      const ozellikler = a.ozellikler.map((o) => ({
        ad: o.ad,
        neden: o.neden.trim(),
        rakipler: o.rakipler.map((x) => x.trim()).filter(Boolean),
        oncelik: o.oncelik,
      }));
      const harita = new Map();
      for (const k of a.kaynaklar) {
        const url = gecerliUrl(k.url);
        if (url && !harita.has(url)) harita.set(url, { baslik: k.baslik.trim() || url, url });
      }
      const kaynaklar = [...harita.values()].slice(0, 40);
      const tetikleyen = ["sen", "kontrol", "zamanlayici"].includes(is?.tetikleyen) ? is.tetikleyen : "sen";

      const r = db
        .prepare(
          `INSERT INTO arastirmalar (fikir_id, durum, tetikleyen, model, baslangic, bitis, ozet, risk_puani,
             pazar_yerleri, rakipler, riskler, ozellikler, kaynaklar)
           VALUES (?, 'tamam', ?, 'Claude (MCP)', COALESCE(?, datetime('now')), datetime('now'), ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          f.id,
          tetikleyen,
          is?.alinma ?? null,
          a.ozet,
          a.risk_puani,
          JSON.stringify(pazarYerleri),
          JSON.stringify(rakipler),
          JSON.stringify(riskler),
          JSON.stringify(ozellikler),
          JSON.stringify(kaynaklar),
        );
      kaydet(
        db,
        f.id,
        `Pazar araştırmasını tamamladı: ${pazarYerleri.length} pazar yeri, ${rakipler.length} rakip, risk puanı ${a.risk_puani}/100`,
        "pazar",
      );
      return {
        arastirma_id: Number(r.lastInsertRowid),
        kaydedilen: {
          pazar_yerleri: pazarYerleri.length,
          rakipler: rakipler.length,
          riskler: riskler.length,
          ozellikler: ozellikler.length,
          kaynaklar: kaynaklar.length,
          elenen_kaynak: a.kaynaklar.length - kaynaklar.length,
        },
        sonraki: is
          ? `Şimdi 2-4 oneri_ekle (is_id=${is.id}) çağır, sonra is_tamamla (is_id=${is.id}).`
          : "İstersen oneri_ekle ile bu araştırmaya dayanan öneriler bırak.",
      };
    }),
);

arac(
  "oneri_ekle",
  "Kullanıcının onayına bir öneri bırakır (agent önerisi). Kullanıcı Öneriler sayfasında kabul ya da reddeder; 'adim' önerisi kabul edilince fikrin planına eklenir. Bir işi yaparken (is_id ile) ya da kullanıcıya bir adım/karar/risk/fırsat önermek istediğinde kullan. Sistemin kendisi için öneri: tur='sistem', fikir_id boş.",
  {
    is_id: id("Öneri bir işin sonucuysa işin id'si (agent ve fikir oradan alınır).").optional(),
    fikir_id: id("Önerinin ait olduğu fikir (tur='sistem' değilse gerekli; is_id verilirse işin fikri kullanılır).").optional(),
    tur: z
      .enum(["adim", "karar", "risk", "firsat", "sistem"])
      .describe("adim = plana eklenecek yapılacak iş (başlık iş cümlesi), karar, risk, firsat, sistem = Fikir Atölyesi'nin kendisi için iyileştirme."),
    baslik: metin("Kısa başlık (en fazla 200 karakter)."),
    metin: z.string().describe("1-3 cümle gerekçe / nasıl yapılacağı."),
    agent: z
      .enum(["kontrol", "pazar", "sistem"])
      .optional()
      .describe("Öneriyi bırakan agent (is_id yoksa). Varsayılan: sistem önerisinde 'sistem', diğerlerinde 'kontrol'."),
  },
  (a, { db, kid }) =>
    islem(db, () => {
      let is = null;
      if (a.is_id) is = acikIsBul(db, kid, a.is_id);
      const agent = is?.agent ?? a.agent ?? (a.tur === "sistem" ? "sistem" : "kontrol");
      let fikirId = a.fikir_id ?? is?.fikir_id ?? null;
      if (a.tur === "sistem") fikirId = a.fikir_id ?? null;
      if (a.tur !== "sistem" && fikirId == null) throw new AracHatasi("Bu öneri türü için fikir_id gerekli.");
      const f = fikirId != null ? fikirBul(db, kid, fikirId) : null;
      const baslik = a.baslik.slice(0, 200);
      const r = db
        .prepare("INSERT INTO oneriler (kullanici_id, fikir_id, agent, tur, baslik, metin) VALUES (?, ?, ?, ?, ?, ?)")
        .run(kid, f?.id ?? null, agent, a.tur, baslik, a.metin.trim());
      if (f) kaydet(db, f.id, `“${baslik}” önerisini bıraktı`, agent);
      return { oneri_id: Number(r.lastInsertRowid), mesaj: "Öneri kullanıcının onayına sunuldu." };
    }),
);

arac(
  "is_tamamla",
  "Aldığın bir işi tamamlandı olarak kapatır ve kısa sonucunu yazar. Talimattaki tüm kayıtları (arastirma_kaydet, oneri_ekle) yaptıktan sonra en son bunu çağır.",
  { is_id: id("İşin id'si."), sonuc: metin("Tek cümlelik kısa sonuç özeti.") },
  ({ is_id, sonuc }, { db, kid }) =>
    islem(db, () => {
      const is = acikIsBul(db, kid, is_id);
      db.prepare(
        "UPDATE is_kuyrugu SET durum = 'tamam', bitis = datetime('now'), sonuc = ? WHERE id = ? AND kullanici_id = ?",
      ).run(sonuc, is.id, kid);
      // Agent'lar sayfasında görünsün diye tamamlanmış bir çalışma kaydı.
      db.prepare(
        `INSERT INTO agent_calismalari (kullanici_id, agent, fikir_id, durum, baslangic, bitis, ozet)
         VALUES (?, ?, ?, 'tamam', COALESCE(?, datetime('now')), datetime('now'), ?)`,
      ).run(kid, is.agent, is.fikir_id, is.alinma ?? null, `${sonuc} (Claude oturumu, MCP)`);
      if (is.fikir_id != null) kaydet(db, is.fikir_id, `${IS_TURU_AD[is.tur] ?? is.tur} işini tamamladı: ${sonuc}`, is.agent);
      const kalan = acikIsler(db, kid, null).length;
      return { mesaj: `İş #${is.id} tamamlandı.`, kalan_acik_is: kalan };
    }),
);

// --- Kabul edilen sistem önerileri ------------------------------------------

arac(
  "kabul_edilen_sistem_onerileri",
  "Kullanıcının kabul ettiği ama henüz uygulanmamış sistem iyileştirme önerilerini listeler (Fikir Atölyesi'nin kendi kodu için). Kullanıcı \"kabul edilen sistem önerilerini uygula\" dediğinde ya da bu sistemin kodunda çalışmaya başlarken çağır. Birini uyguladıktan sonra sistem_onerisi_uygulandi ile işaretle.",
  { hepsi: z.boolean().optional().describe("true ise uygulanmış olanlar da listelenir.") },
  ({ hepsi }, { db, kid }) => {
    const oneriler = db
      .prepare(
        `SELECT id, agent, baslik, metin, olusturma, uygulanma, uygulama_notu FROM oneriler
         WHERE kullanici_id = ? AND fikir_id IS NULL AND durum = 'kabul' ${hepsi ? "" : "AND uygulanma IS NULL"}
         ORDER BY id`,
      )
      .all(kid);
    return {
      toplam: oneriler.length,
      oneriler,
      ipucu: oneriler.length
        ? "Her öneriyi kodda uygula, test et; sonra sistem_onerisi_uygulandi (oneri_id, not) çağır."
        : "Uygulanmayı bekleyen kabul edilmiş sistem önerisi yok.",
    };
  },
  true,
);

arac(
  "sistem_onerisi_uygulandi",
  "Kabul edilmiş bir sistem önerisini uygulandı olarak işaretler ve ne yapıldığını kısa bir notla yazar. Yalnızca öneriyi kodda gerçekten uyguladıktan sonra çağır.",
  { oneri_id: id("Önerinin id'si."), not: metin("Ne değişti, tek iki cümle.") },
  ({ oneri_id, not }, { db, kid }) =>
    islem(db, () => {
      const o = db
        .prepare("SELECT id, baslik, uygulanma FROM oneriler WHERE id = ? AND kullanici_id = ? AND fikir_id IS NULL AND durum = 'kabul'")
        .get(oneri_id, kid);
      if (!o) throw new AracHatasi(`Kabul edilmiş #${oneri_id} numaralı bir sistem önerisi bulunamadı.`);
      if (o.uygulanma) throw new AracHatasi(`#${oneri_id} zaten uygulandı olarak işaretli (${o.uygulanma}).`);
      db.prepare("UPDATE oneriler SET uygulanma = datetime('now'), uygulama_notu = ? WHERE id = ?").run(not, o.id);
      return { mesaj: `“${o.baslik}” uygulandı olarak işaretlendi.` };
    }),
);

// ---------------------------------------------------------------------------
// Başlat
// ---------------------------------------------------------------------------

const tasiyici = new StdioServerTransport();
await sunucu.connect(tasiyici);
console.error(`[fikir-atolyesi-mcp] hazır · veritabanı: ${DB_YOLU}`);
