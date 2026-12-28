# Ücretsiz çalışma düzeni (MCP + iş sırası)

Kullanıcı kararı (2 Aralık 2026): Sistem üzerinden **hiçbir ücret ödenmeyecek**.

## Kurallar
1. **Ücretli API yok.** Ücretli model katmanı (`src/lib/model.ts`), `@anthropic-ai/sdk` paketi, `FIKIR_UCRETLI_API` bayrağı ve Ayarlar'daki API anahtarı alanı sistemden tamamen kaldırıldı (19 Aralık 2026). Tüm agent işleri iş sırasına girer ve Claude oturumu aboneliğle (MCP) yapar; eski sürümlerden kalan `anthropic_api_key` ve API model seçimleri veritabanı açılışında silinir.
2. **İş sırası.** Agent işleri `is_kuyrugu` tablosuna eklenir; Claude oturumları MCP üzerinden alır ve sonuçları yazar.
3. **Kaynak etiketi.** MCP üzerinden yapılan her yazma `gecmis`'e kaynağıyla yazılır: `claude` ya da işi yapan agent kimliği (`pazar`, `kontrol`, `sistem`).

## Veri: `is_kuyrugu`
| alan | tip | not |
|---|---|---|
| id | INTEGER PK | |
| kullanici_id | INTEGER FK | |
| agent | TEXT | `pazar` \| `kontrol` \| `sistem` |
| tur | TEXT | `arastirma` \| `fikir_onerisi` \| `sistem_onerisi` |
| fikir_id | INTEGER NULL FK (CASCADE) | sistem önerisinde NULL |
| tetikleyen | TEXT | `sen` \| `kontrol` \| `zamanlayici` |
| durum | TEXT | `bekliyor` \| `alindi` \| `tamam` \| `iptal` |
| olusturma, alinma, bitis | TEXT | |
| sonuc | TEXT NULL | kısa özet |

Aynı (kullanici, tur, fikir_id) için `bekliyor`/`alindi` durumunda ikinci iş eklenmez. `alindi` durumunda 2 saatten uzun kalan iş tekrar `bekliyor` sayılır.

## Sözleşme eklemeleri (ön yüz için)
`@/lib/zeka`:
```ts
export type IsTuru = "arastirma" | "fikir_onerisi" | "sistem_onerisi";
export type Is = { id: number; agent: AgentId; tur: IsTuru; fikir_id: number | null; fikir_baslik: string | null;
  tetikleyen: string; durum: "bekliyor" | "alindi" | "tamam" | "iptal"; olusturma: string; bitis: string | null; sonuc: string | null };
export function isleriGetir(kid: number, durum?: Is["durum"] | "acik"): Is[];   // "acik" = bekliyor + alindi
export function acikIsSayisi(kid: number): number;
export function fikirdeAcikIs(kid: number, fikirId: number, tur?: IsTuru): Is | null;
export function mcpDurumu(kid: number): { sonErisim: string | null };           // MCP'nin son yazma/okuma zamanı
```
`@/app/actions/zeka`: `arastirmaBaslat`, `fikirOnerisiIste`, `sistemOnerisiIste` her zaman işi sıraya ekler (aynı alanlar). Yeni: `isIptal(form)` — alan `is_id`.
`GET /api/durum`: `{ calisiyor, bekleyenOneri, acikIs }`.
`calisanVarMi` yalnızca gerçekten çalışan (API) işler için; sıradaki işler "çalışıyor" sayılmaz.

## MCP sunucusu
- Dosya: `mcp/sunucu.mjs` (bağımsız Node betiği, `@modelcontextprotocol/sdk` + `node:sqlite`), aynı veritabanı dosyasını kullanır.
- Kullanıcı: `FIKIR_KULLANICI` ortam değişkeni (kullanıcı adı); yoksa ilk kullanıcı.
- Araçlar (adlar Türkçe, açıklamalar Claude'un doğru kullanacağı netlikte):
  - `fikirleri_listele` (durum?) · `fikir_getir` (id: adımlar, son araştırma, bekleyen öneriler, son 15 geçmiş) · `klasorden_fikir_bul` (klasor_yolu: bu klasöre bağlı fikir)
  - `fikir_ekle` · `fikir_guncelle` (baslik, aciklama, etiketler, klasor_yolu, durum, iptal_nedeni, ilerleme/otomatik)
  - `adim_ekle` · `adim_guncelle` (bitti, metin) · `not_ekle` (oturum notu → geçmiş)
  - `bekleyen_isler` · `is_al` (durumu `alindi` yapar ve işi yapmak için gereken talimatı + fikir bağlamını döndürür) · `arastirma_kaydet` (is_id?, fikir_id, ozet, risk_puani, pazar_yerleri, rakipler, riskler, ozellikler, kaynaklar — şema `@/lib/zeka` tipleriyle aynı) · `oneri_ekle` · `is_tamamla` (is_id, sonuc)
- Her araç çağrısında `ayarlar.mcp_son_erisim` güncellenir.

## Uygulama (Backend, 2 Aralık 2026)
- **Şema tek yerde:** `mcp/sema.mjs` (`SEMA_SQL`, `BAGLANTI_AYARLARI` = WAL + `busy_timeout=5000` + foreign_keys, `ETKIN_DURUM_SQL`, `IS_TURU_AD`, `isKuyrugunaEkle(db, kid, tur, fikirId, tetikleyen)`). `src/lib/db.ts` ve `mcp/sunucu.mjs` ikisi de bunu kullanır.
- **Açılış temizliği** (`db.ts`): yalnızca `durum = 'calisiyor'` kalmış araştırma ve agent çalışmaları hata yapılır; `is_kuyrugu`'na dokunulmaz.
- **Model katmanı yok:** ücretli API'yi çağıran kod kalmadı; panelden Claude yalnızca bilgisayardaki Claude Code ile (abonelik) çalışır. Bkz. `src/lib/claude-gorev.ts` ücret koruması (ayar dosyası denetimi, `apiKeySource` doğrulaması, ücret kilidi).
- **Sıraya ekleme** `src/lib/is-kuyrugu.ts`: `isEkle(kid, tur, fikirId, tetikleyen) → { isId, yeni }`, `isIptalEt(kid, isId)`, `isTuruAd(tur)`.
  - `agentler/pazar.ts` `arastirmaBaslat` → API kapalıyken `{ durum: "siraya-eklendi" | "zaten-sirada", isId }`.
  - `agentler/kontrol.ts` `fikirOnerisi` ve `agentler/sistem.ts` `sistemOnerisi` → `"siraya-eklendi" | "zaten-sirada"`.
  - `yeniFikir` (fikirOlustur sonrası Kontrol): araştırmayı `tetikleyen: "kontrol"` ile sıraya ekler, geçmişe "Pazar araştırması sıraya eklendi" (kaynak `kontrol`).
  - Zamanlayıcı: API kapalıyken zamanı gelen araştırmaları `tetikleyen: "zamanlayici"` ile sıraya ekler. "Son" zaman = son araştırma başlangıcı ile son açılan araştırma işinin `olusturma`'sından yenisi; açık araştırma işi olan fikir atlanır.
- **Geçmiş:** eylemler "Pazar araştırması sıraya eklendi" / "Öneri hazırlama işi sıraya eklendi" yazar; sistem önerisi fikre bağlı olmadığından geçmiş kaydı yoktur. `isIptal` → "<İş türü> işini iptal etti".

## MCP sunucusu: çalıştırma ve bağlama
- Paket: `@modelcontextprotocol/sdk@1.32.2` (kesin sürüm; zod 4 ile uyumlu). Çalıştırma: `npm run mcp` ya da `node mcp/sunucu.mjs`.
- Veritabanı: `FIKIR_DB`; yoksa `<uygulama>/veri/fikir-atolyesi.db`. Dosya ya da kullanıcı yoksa araçlar "Önce sistemi açıp hesabını kur" hatası döner; dosya oluşturulmaz. Var olan veritabanında yalnızca eksik tablolar (`CREATE TABLE IF NOT EXISTS`, ör. `is_kuyrugu`) eklenir.
- Kaynak etiketleri: genel yazmalar `claude`; `arastirma_kaydet` → `pazar`; `oneri_ekle` / `is_tamamla` → işin agent'ı (işsiz öneride `agent` alanı ya da varsayılan). `fikir_ekle` Kontrol gibi araştırma işini sıraya ekler.
- `is_al`: `is_id` verilmezse en eski bekleyen iş; 2 saatten eski `alindi` iş yeniden alınabilir. Talimat + iş + fikir bağlamı metin olarak döner (sistem önerisinde `GEREKSINIMLER.md` ve `docs/TASARIM.md` mutlak yolları).
- `is_tamamla`: işi `tamam` yapar, Agent'lar sayfasında görünsün diye `agent_calismalari`'na tamamlanmış kayıt ekler, fikirdeyse geçmişe yazar.
- `arastirma_kaydet`: `model = 'Claude (MCP)'`, `tetikleyen` işten (yoksa `sen`), `baslangic` = işin alınma zamanı; url'ler yalnızca http(s), boş fiyat → "bulunamadı", kaynaklar en fazla 40.

Claude Code'a bağlamak (proje dışından da çalışır, kullanıcı kapsamı):
```
claude mcp add fikir-atolyesi --scope user -- node "C:\yol\fikir-atolyesi-app\uygulama\mcp\sunucu.mjs"
```
ya da `.mcp.json` / Claude Desktop yapılandırması:
```json
{
  "mcpServers": {
    "fikir-atolyesi": {
      "command": "node",
      "args": ["C:\\yol\\fikir-atolyesi-app\\uygulama\\mcp\\sunucu.mjs"],
      "env": { "FIKIR_DB": "C:\\yol\\fikir-atolyesi-app\\uygulama\\veri\\fikir-atolyesi.db" }
    }
  }
}
```
