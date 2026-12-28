# Frontend ↔ Backend Sözleşmesi

> **Not (19 Aralık 2026):** Ücretli API sistemden kaldırıldı. `src/lib/model.ts`, `ucretliApiAcik`, `yapayZekaKaydet*`, API anahtarı ve model seçimiyle ilgili aşağıdaki maddeler artık geçerli değildir; agent işleri her zaman iş sırasına girer.

Ön yüz yalnızca buradaki fonksiyonları kullanır. Backend bunları birebir bu imzalarla yazar.
Mevcut dosyalar (`src/lib/db.ts`, `auth.ts`, `fikirler.ts`, `durumlar.ts`, `zaman.ts`, `src/app/actions/auth.ts`, `fikir.ts`) korunur; aşağıdakiler eklenir.

## Mevcut (değişmez)
- `@/lib/auth`: `girisGerekli(): Promise<Kullanici>`, `aktifKullanici()`, `kullaniciVarMi()`
- `@/lib/fikirler`: `fikirleriGetir(kid)`, `fikirGetir(kid, id)`, `adimlariGetir(fid)`, `gecmisiGetir(fid, limit?)`, `sonGecmis(kid, limit?)`, `ilerleme(f)`, `etiketListesi(s)`, `ayarGetir(kid, anahtar, varsayilan)`, tipler `Fikir`, `Adim`, `GecmisKaydi`
- `@/lib/durumlar`: `DURUMLAR`, `durumBul`, `gecerliDurum`, `kaynakAd` — **Backend `renk` alanlarını Tailwind sınıfı yerine tasarım token adına çevirir**: her durum `{ id, ad, renk: "gray"|"orange"|"blue"|"yellow"|"green"|"red" }` olur. `kaynakAd` agent kimliklerini de tanır (`kontrol`, `pazar`, `sistem`, `frontend`, `backend` → Türkçe adları).
- `@/lib/zaman`: `goreceZaman(sqlZaman)`
- `@/app/actions/auth`: `girisYap`, `ilkHesabiOlustur`, `cikisYap`, `sifreDegistir`, `adDegistir`, tip `FormDurumu`
- `@/app/actions/fikir`: `fikirOlustur`, `fikirBilgileriniGuncelle`, `durumDegistir`, `ilerlemeAyarla`, `adimEkle`, `adimDurumu`, `adimSil`, `fikirSil`, `arastirmaSikligiKaydet` (form alanları aynı kalır: `fikir_id`, `adim_id`, `metin`, `durum`, `iptal_nedeni`, `ilerleme`, `otomatik`, `onay`, `siklik`, `saat`, `baslik`, `aciklama`, `etiketler`, `klasor_yolu`)
  - `fikirOlustur` artık kaydettikten sonra Kontrol agent'ını tetikler (API anahtarı varsa pazar araştırmasını arka planda başlatır).

## Yeni: `@/lib/agent-tanimlari` (istemci tarafında da kullanılabilir, `server-only` YOK)
```ts
export type AgentId = "kontrol" | "pazar" | "sistem" | "frontend" | "backend";
export type AgentTanimi = {
  id: AgentId; ad: string;           // "Kontrol", "Pazar Araştırma", "Sistem Geliştirme", "Frontend", "Backend"
  rol: string;                        // tek cümle
  aciklama: string;                   // 2-3 cümle
  renk: "indigo" | "teal" | "green" | "purple" | "orange";
  calismaYeri: "sistem" | "gelistirme"; // gelistirme = Claude Code içinde çalışır (frontend, backend)
};
export const AGENTLER: AgentTanimi[];
export function agentBul(id: string): AgentTanimi | undefined;
```

## Yeni: `@/lib/zeka` (server-only) — okuma fonksiyonları
```ts
export type ArastirmaDurumu = "bekliyor" | "calisiyor" | "tamam" | "hata";
export type PazarYeri = { ad: string; tur: string; neden: string; url?: string };
export type Rakip = { ad: string; url?: string; fiyat: string; fiyatModeli?: string; guclu?: string; zayif?: string };
export type Risk = { baslik: string; seviye: 1|2|3|4|5; aciklama: string };
export type Ozellik = { ad: string; neden: string; rakipler: string[]; oncelik: "sart" | "onemli" | "iyi" };
export type Kaynak = { baslik: string; url: string };
export type Arastirma = {
  id: number; fikir_id: number; fikir_baslik: string;
  durum: ArastirmaDurumu; tetikleyen: "sen" | "kontrol" | "zamanlayici";
  baslangic: string; bitis: string | null;
  ozet: string | null; risk_puani: number | null;   // 0-100
  pazar_yerleri: PazarYeri[]; rakipler: Rakip[]; riskler: Risk[];
  ozellikler: Ozellik[]; kaynaklar: Kaynak[]; hata: string | null;
};
export function arastirmalariGetir(kid: number): Arastirma[];                 // yeniden eskiye
export function arastirmaGetir(kid: number, id: number): Arastirma | null;
export function fikirArastirmalari(kid: number, fikirId: number): Arastirma[];

export type OneriDurumu = "bekliyor" | "kabul" | "red";
export type Oneri = {
  id: number; fikir_id: number | null; fikir_baslik: string | null;
  agent: AgentId; tur: "adim" | "karar" | "risk" | "firsat" | "sistem";
  baslik: string; metin: string; durum: OneriDurumu; olusturma: string;
};
export function onerileriGetir(kid: number, durum?: OneriDurumu): Oneri[];
export function bekleyenOneriSayisi(kid: number): number;
export function fikirOnerileri(kid: number, fikirId: number): Oneri[];

export type AgentCalismasi = {
  id: number; agent: AgentId; fikir_id: number | null; fikir_baslik: string | null;
  durum: "calisiyor" | "tamam" | "hata"; baslangic: string; bitis: string | null;
  ozet: string | null; hata: string | null;
};
export function agentCalismalari(kid: number, agent?: AgentId, limit?: number): AgentCalismasi[];
export type AgentOzeti = { agent: AgentId; calisiyor: boolean; son: AgentCalismasi | null; toplam: number; model: string };
export function agentOzetleri(kid: number): AgentOzeti[];

export type YapayZekaAyarlari = {
  anahtarVar: boolean; anahtarSonu: string | null;   // anahtarın son 4 karakteri, ör. "…a1B2"
  anahtarKaynagi: "ayar" | "ortam" | null;           // "ortam" ise ön yüz "silinemez" der
  varsayilanModel: string;
  agentModelleri: Record<AgentId, string>;           // ETKİN model (özel seçim yoksa varsayılan)
  agentSecimleri: Record<AgentId, string>;           // agent'a özel KAYITLI model; yoksa "" (= varsayılanı kullan). frontend/backend için hep "".
  modelSecenekleri: { id: string; ad: string }[];
};
export function yapayZekaAyarlari(kid: number): YapayZekaAyarlari;
export function calisanVarMi(kid: number): boolean;   // herhangi bir araştırma/agent çalışıyorsa true (sayfa otomatik yenileme için)
// fikirId: undefined = herhangi bir iş, null = fikre bağlı olmayan (genel) iş, sayı = o fikirdeki iş.
// Pazar agent'ı için o fikirde bekleyen/çalışan araştırma da sayılır.
export function agentCalisiyorMu(kid: number, agent: AgentId, fikirId?: number | null): boolean;
export function fikirdeCalisanVar(kid: number, fikirId: number): boolean;  // o fikirde araştırma ya da herhangi bir agent çalışıyor mu
```

## Yeni: `@/app/actions/zeka` ("use server") — form eylemleri
Hepsi `(form: FormData) => Promise<void>`; uzun işler arka planda başlar, eylem hemen döner.
- `arastirmaBaslat` — alan: `fikir_id`. Pazar araştırmasını başlatır.
- `oneriKabul` — alan: `oneri_id`. Kabul eder; `tur === "adim"` ise fikre adım olarak ekler (kaynak: ilgili agent).
- `oneriReddet` — alan: `oneri_id`.
- `sistemOnerisiIste` — alan yok. Sistem Geliştirme agent'ını çalıştırır; sonuçlar `tur: "sistem"` öneri olarak gelir.
- `fikirOnerisiIste` — alan: `fikir_id`. Kontrol agent'ı fikre göre sıradaki adım/karar önerileri üretir.
- `yapayZekaKaydet` — alanlar: `api_anahtari` (boşsa mevcut korunur), `anahtari_sil` ("1" ise siler), `varsayilan_model`, `model_<agentId>`.
  - Önce tüm alanlar doğrulanır, sonra yazılır; hata varsa hiçbir şey yazılmaz.
  - `model_<agentId>` boş gelirse agent'a özel kayıt silinir (varsayılan model kullanılır). Gönderilmeyen alanlara dokunulmaz.
  - `calismaYeri === "gelistirme"` olan agent'ların (frontend, backend) `model_<id>` alanı yok sayılır.
  - Anahtar ortam değişkeninden geliyorsa `anahtari_sil=1` → hata: "Anahtar ortam değişkeninden geliyor; buradan silinemez."
- Ayrıca `(_: FormDurumu, form) => Promise<FormDurumu>` biçimli `yapayZekaKaydetDurumlu` (aynı iş, sonuç mesajıyla; `useActionState` için). Hata dönüşünde `degerler` içinde gönderilen `varsayilan_model` ve `model_<agentId>` değerleri geri gelir; API anahtarı ASLA geri dönmez.

## Yeni: `GET /api/durum`
Giriş yapmış kullanıcı için `{ calisiyor: boolean, bekleyenOneri: number, acikIs: number }` döner (`acikIs` = iş sırasındaki bekliyor + alindi iş sayısı; `calisiyor` yalnızca gerçekten çalışan API işleri). Ön yüz bir şey çalışırken 3 sn'de bir sorup `router.refresh()` yapar.

## Backend uygulama notları (sözleşmeye eklemeler)
- `@/lib/durumlar`: `yazi`/`zemin` alanları kaldırıldı; ek tip `DurumRengi`. `kaynakAd` ayrıca `zamanlayici` → "Zamanlayıcı" tanır; agent kimlikleri "<Ad> agent'ı" biçiminde döner (ör. `pazar` → "Pazar Araştırma agent'ı").
- `@/lib/agent-tanimlari`: ek olarak `AGENT_IDLERI` dışa aktarılır.
- `@/lib/zeka` ek fonksiyonlar: `oneriGetir(kid, id)`, `sonTamamArastirma(kid, fikirId)`, `anahtarKaynagi(kid): "ayarlar" | "ortam" | null` (anahtar ortam değişkeninden geliyorsa ön yüz "silinemez" diyebilir).
- `YapayZekaAyarlari.agentModelleri`: her agent için **etkin** model (agent'a özel seçim yoksa varsayılan). `yapayZekaKaydet`'te `model_<agentId>` boş gönderilirse "varsayılanı kullan" olarak kaydedilir.
- `AgentOzeti.model`: `calismaYeri === "gelistirme"` olan agent'lar (frontend, backend) için `"Claude Code"`.
- `arastirmaBaslat`: API anahtarı yoksa `durum: "hata"` ve Türkçe `hata` mesajlı bir araştırma kaydı oluşturur (kullanıcı nedenini görür). Aynı fikir için çalışan araştırma varsa yenisini başlatmaz.
- `@/lib/zeka` `anahtarKaynagi(kid)` artık `"ayar" | "ortam" | null` döner (eskiden `"ayarlar"`).

## Ek (inceleme düzeltmeleri)
- `@/app/actions/auth`: `FormDurumu = { hata?: string; tamam?: string; degerler?: Record<string, string> } | undefined`. `degerler` hata durumunda formu yeniden doldurmak içindir; şifre/API anahtarı asla dönmez. `girisYap` hata döndüğünde `degerler: { kullanici_adi }` döner.
- `@/app/actions/fikir`:
  - `fikir_id` bulunamazsa ya da kullanıcıya ait değilse eylemler hata fırlatmaz, sessizce döner (sayfa çökmez). `oneriKabul`/`oneriReddet` de öneri yoksa sessizce döner.
  - Yeni `fikirSilDurumlu(_: FormDurumu, form: FormData): Promise<FormDurumu>` — alanlar `fikir_id`, `onay`. Başlık eşleşirse siler ve `/fikirler`'e yönlendirir; eşleşmezse `{ hata: "Başlık eşleşmedi." }`, fikir yoksa `{ hata: "Fikir bulunamadı." }`. Eski `fikirSil` aynen kalır.
  - Yeni `arastirmaSikligiKaydetDurumlu(_: FormDurumu, form: FormData): Promise<FormDurumu>` — alanlar `siklik` (`saatlik|gunluk|haftalik|elle`), `saat` (`SS:DD`, `^([01]\d|2[0-3]):[0-5]\d$`). Sıklık geçersizse hata; `gunluk`/`haftalik` için saat zorunlu, diğerlerinde verilirse doğrulanır; hata varsa hiçbir şey yazılmaz. Başarıda `{ tamam: "Kaydedildi." }`. Eski `arastirmaSikligiKaydet` aynı doğrulamayla (sessizce) çalışır.
- Zamanlayıcı (sunucunun yerel saatine göre, dakikada bir): kapsam `fikir` (Ham fikir), `deger`, `aktif` durumları; `bekle`, `tamam`, `iptal` dışarıda.
  - Saatlik: son araştırmadan ≥ 1 saat geçtiyse.
  - Günlük: bugünkü `arastirma_saati` geçtiyse ve son araştırma bu saatten önceyse.
  - Haftalık: günlük koşulu + son araştırmadan en az 6 gün geçmişse.
- Agent işlerinin toplam üst süresi 12 dakikadır; süre dolunca model çağrıları iptal edilir (AbortSignal) ve iş `"Süre aşıldı: iş 12 dakika içinde tamamlanamadı."` hatasıyla kapanır (pazar araştırmasıysa araştırma kaydı da).
- Pazar araştırmasında pazar yeri ve rakip `url` alanları yalnızca `http(s)://` ile başlıyorsa saklanır; değilse `undefined`.

- `GET /api/durum`: giriş yoksa `401 { hata }`. Not: `src/proxy.ts` çerezsiz istekleri `/giris`'e yönlendirdiği için çerez hiç yoksa yanıt yönlendirme olur.

## Ücretsiz düzen (iş sırası + MCP) — bkz. `docs/UCRETSIZ-DUZEN.md`
`@/lib/zeka` (server-only) ek:
```ts
export type IsTuru = "arastirma" | "fikir_onerisi" | "sistem_onerisi";
export type IsDurumu = "bekliyor" | "alindi" | "tamam" | "iptal";
export type Is = { id: number; agent: AgentId; tur: IsTuru; fikir_id: number | null; fikir_baslik: string | null;
  tetikleyen: string; durum: IsDurumu; olusturma: string; bitis: string | null; sonuc: string | null };
export function isleriGetir(kid: number, durum?: IsDurumu | "acik"): Is[];   // yeniden eskiye; "acik" = bekliyor + alindi
export function isGetir(kid: number, id: number): Is | null;
export function acikIsSayisi(kid: number): number;
export function fikirdeAcikIs(kid: number, fikirId: number, tur?: IsTuru): Is | null;   // en eski açık iş
export function ucretliApiAcik(): boolean;                                   // yalnızca FIKIR_UCRETLI_API === "1" (model.ts'ten yeniden dışa aktarılır)
export function mcpDurumu(kid: number): { sonErisim: string | null };        // SQLite UTC "YYYY-MM-DD HH:MM:SS" (goreceZaman ile kullanılabilir)
```
- `Is.durum`: 2 saatten uzun `alindi` kalan iş `bekliyor` olarak döner.
- Ücretli API kapalıyken (varsayılan) `yapayZekaAyarlari(kid)` → `anahtarVar: false`, `anahtarSonu: null`, `anahtarKaynagi: null`; `anahtarKaynagi(kid)` → `null`.
- `calisanVarMi`, `agentCalisiyorMu`, `fikirdeCalisanVar` yalnızca gerçekten çalışan API işlerini sayar; sıradaki işler sayılmaz.

`@/app/actions/zeka` ek/değişen:
- `arastirmaBaslat`, `fikirOnerisiIste`, `sistemOnerisiIste`: ücretli API kapalıyken işi sıraya ekler (aynı tür+fikir için açık iş varsa yenisini eklemez). Yeni iş eklendiyse geçmişe "Pazar araştırması sıraya eklendi" / "Öneri hazırlama işi sıraya eklendi" yazar (sistem önerisi fikre bağlı olmadığı için geçmiş yazmaz). Hata kaydı oluşturulmaz.
- `isIptal(form: FormData): Promise<void>` — alan `is_id`. Yalnızca kullanıcıya ait ve açık (bekliyor/alindi) işi `iptal` yapar; değilse sessizce döner. Fikre bağlıysa geçmişe "<İş türü> işini iptal etti".
- `yapayZekaKaydet*` değişmedi (API anahtarı alanı ön yüzden kaldırılabilir; gönderilirse yine kaydedilir ama bayrak olmadan kullanılmaz).

`@/app/actions/fikir`: `fikirOlustur` sonrası Kontrol, API kapalıyken pazar araştırmasını sıraya ekler (`tetikleyen: "kontrol"`) ve geçmişe "Pazar araştırması sıraya eklendi" (kaynak `kontrol`) yazar.

Geçmiş `kaynak` değerlerine `claude` eklendi (MCP üzerinden Claude oturumunun yaptığı genel değişiklikler); `kaynakAd("claude")` → "Claude".
