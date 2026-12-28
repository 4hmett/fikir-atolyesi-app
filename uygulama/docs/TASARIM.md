# Fikir Atölyesi — Tasarım Dili

Hedef: macOS Sonoma / iOS 18 uygulamaları gibi görünen, profesyonel, sakin ve derinlikli bir arayüz.
"Klasik yapay zeka tasarımı" (mor gradyan kahraman alanı, her şeyde aynı kart, emoji başlıklar) **kullanılmaz**.
Apple'ın logosu, adı ya da marka varlıkları kullanılmaz; yalnızca tasarım dili örnek alınır.

## Yazı
- Font yığını: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", "Segoe UI Variable", "Segoe UI", sans-serif`. Inter `next/font/google` ile yüklenir (Windows'ta SF yok).
- Büyük başlık (Large Title): 34px, 700, letter-spacing -0.022em.
- Başlık 2: 22px / 600, -0.017em. Başlık 3: 17px / 600.
- Gövde: 15px / 400 (Apple "body" 17pt'nin masaüstü karşılığı). İkincil: 13px, `label-secondary`.
- Rakamlar `tabular-nums`.
- Inter `opsz` ekseniyle yüklenir ve `font-optical-sizing: auto` açıktır: büyük başlıklar otomatik olarak "Display" kesimine geçer (SF Pro Display/Text ayrımı gibi).

## Ölçek (büyük pencere)
- Arayüz 1280px genişliğe göre tasarlanır (yazılar, kutular `px` ile). Pencere büyüdükçe `globals.css`'teki medya sorguları `--olcek` değişkenini artırır ve `html { zoom: var(--olcek) }` her şeyi (yazı, kutu, SVG simge, gölge, boşluk) aynı oranda büyütür. Basamaklar (genişlik **ve** yükseklik koşulu): 1400→1.05, 1500→1.1, 1600→1.15, 1720→1.2, **1840→1.25 (1920×1080 tam ekran)**, 2100→1.35, 2400→1.5, 2800→1.7. 1280 ve altı, tablet ve telefon 1'dir.
- `zoom` altında `vh/vw/dvh` da büyür. Ekran yüksekliği gerekiyorsa `min-h-dvh` yerine **`min-h-ekran` / `h-ekran`** (100dvh ÷ ölçek), genişlik gerekiyorsa `calc(46vw/var(--olcek))` gibi bölünmüş değer kullanılır. Ham `vh`/`vw`/`*-screen` sınıfları yazılmaz.
- Electron başlık katmanı gerçek piksel olduğundan masaüstü kuralları ölçeğe bölünür: araç çubuğu `calc(44px / var(--olcek))`, sağ boşluk `calc(140px / var(--olcek))` — ekranda her ölçekte tam 44px / 140px.
- Breakpoint'ler (`lg`, `xl`, `2xl`) gerçek pencere genişliğiyle çalışır; geniş ekrana özel düzenler (ör. Ayarlar bölüm dizini) `2xl:` ile açılır.

## Renkler (Apple sistem renkleri, açık / koyu)
CSS değişkeni olarak `globals.css`'te tanımlanır, Tailwind'e `@theme` ile bağlanır. Koyu mod `prefers-color-scheme: dark` ile.

| Token | Açık | Koyu |
|---|---|---|
| `bg` (pencere) | #F5F5F7 | #000000 |
| `bg-grouped` | #F2F2F7 | #000000 |
| `surface` (gruplanmış hücre) | #FFFFFF | #1C1C1E |
| `surface-2` | #F2F2F7 | #2C2C2E |
| `label` | #1D1D1F | #F5F5F7 |
| `label-secondary` | rgba(60,60,67,.60) | rgba(235,235,245,.60) |
| `label-tertiary` | rgba(60,60,67,.30) | rgba(235,235,245,.30) |
| `separator` | rgba(60,60,67,.18) | rgba(84,84,88,.55) |
| `fill` (gri dolgu) | rgba(120,120,128,.12) | rgba(120,120,128,.24) |
| `blue` (vurgu) | #007AFF | #0A84FF |
| `green` | #34C759 | #30D158 |
| `orange` | #FF9500 | #FF9F0A |
| `red` | #FF3B30 | #FF453A |
| `yellow` | #FFCC00 | #FFD60A |
| `teal` | #30B0C7 | #40C8E0 |
| `indigo` | #5856D6 | #5E5CE6 |
| `purple` | #AF52DE | #BF5AF2 |
| `gray` | #8E8E93 | #8E8E93 |

Durum renkleri: Ham fikir = gray, Değerlendiriliyor = yellow/orange, Devam ediyor = blue, Beklemede = orange, Tamamlandı = green, İptal = red.
Agent renkleri: Kontrol = indigo, Pazar Araştırma = teal, Frontend = purple, Backend = orange, Sistem Geliştirme = green.

## Uygulama simgesi (logo)
- Apple tarzı "squircle" (köşe yarıçapı boyutun ~%22.5'i, mümkünse `border-radius` + hafif iç gölge), dikey gradyan: #5E5CE6 → #0A84FF.
- Ortasında beyaz, ince çizgili ampul glifi; üstte çok hafif parlaklık (beyaz %18 → %0 gradyan).
- Bileşen: `<UygulamaSimgesi boyut={28|64|96} />`. Giriş ekranında 96px, kenar çubuğunda 28px.
- Agent simgeleri de aynı squircle biçiminde, kendi renk gradyanlarıyla (`<AgentSimgesi agent="pazar" />`).

## Düzen
- **Kenar çubuğu (macOS Sidebar):** 260px, yarı saydam (`bg-white/70 dark:bg-neutral-900/60 backdrop-blur-2xl`), sağda ince ayırıcı. Bölüm başlıkları küçük gri (11px, 600). Seçili öğe: yuvarlatılmış (8px) `fill` zemin, simge `blue`. Simgeler SF Symbols benzeri ince çizgili SVG (1.6 stroke).
  - Gruplar: **Genel** (Genel Bakış, Fikirler), **Zekâ** (Pazar Araştırması, Öneriler + rozet sayısı, Agent'lar), altta Ayarlar ve kullanıcı.
- **Araç çubuğu (Toolbar):** Her sayfanın üstünde yapışkan (sticky), yarı saydam blur, 52px. Solda geri düğmesi (varsa, "‹ Fikirler" biçiminde mavi), ortada/solda sayfa adı (kaydırınca görünür), sağda eylem düğmeleri.
- **Büyük başlık** araç çubuğunun altında, sayfanın içeriğiyle birlikte kayar.
- İçerik genişliği en fazla 1120px; kenar boşluğu 32px (mobilde 16px).
- Mobilde (<1024px) kenar çubuğu yerine altta iOS tarzı **sekme çubuğu** (Tab Bar), en fazla 5 sekme: Genel Bakış (Özet), Fikirler, Pazar, İşler, Ayarlar. Öneriler'e Genel Bakış widget'ından ve Ayarlar'dan, Agent'lar'a Ayarlar'dan erişilir (bu sayfalarda sırasıyla Genel Bakış / Ayarlar sekmesi seçili görünür; bekleyen öneri sayısı Genel Bakış sekmesinde rozet olarak durur).
- **Masaüstü uygulaması** (`html[data-masaustu="1"]`, bkz. `docs/MASAUSTU.md`): üst 44px pencere başlığıdır. Kenar çubuğunun logo satırı ve araç çubuğu bu alanla birleşir (unified toolbar): araç çubuğu 44px'e iner, sağda Windows pencere düğmeleri için 140px boşluk bırakır; başlık alanı sürüklenebilir, içindeki etkileşimli öğeler değil. Uygulama kabuğunda (kenar çubuğu, araç çubuğu, sekme çubuğu, düğmeler) metin seçilemez; içerik alanında seçilebilir. Tarayıcı sürümünde bunların hiçbiri etkili değildir.

## Bileşenler (`src/components/apple/*`)
- **Düğmeler** (`<Dugme tur="dolu|tonlu|gri|duz|tehlike" boyut="kucuk|orta|buyuk">`):
  - dolu: `blue` zemin, beyaz yazı, 8px yarıçap (macOS) — büyükte 12px ve kapsül değil.
  - tonlu: `blue` %15 zemin, `blue` yazı.
  - gri: `fill` zemin, `label` yazı.
  - duz: zemin yok, `blue` yazı.
  - basılıyken %70 opaklık + hafif ölçek (0.98), geçiş 150ms. Odak halkası 3px `blue` %40.
- **Segment kontrol** (`<SegmentKontrol>`): `fill` zemin, seçili parça beyaz (koyuda #636366) ve hafif gölgeli, 8px yarıçap.
- **Gruplanmış liste** (iOS Settings gibi, `<Grup baslik alt>` + `<Satir>`): 12px yarıçaplı beyaz blok, satırlar arası solda girintili ince ayırıcı, sağda `›` ok ya da değer.
- **Grup başlığı** (`<GrupBasligi>`, `Liste.tsx`): blokların üstündeki 13px, normal ağırlık, büyük harfli, `label-secondary` başlık (iOS). Elle yazılmaz; her yerde bu bileşen kullanılır (`<Grup baslik>` da onu kullanır).
- **Köşe yarıçapı kuralı** — kart yüzeylerinde yalnızca iki değer vardır:
  - **12px**: gruplanmış listeler, `<Kart>`, öneri kartları, liste satırı kartları, iskelet kartları, notlar.
  - **20px**: widget'lar ve büyük yüzeyler (rapor özeti, büyük boş durum yüzeyi, yeni fikir sheet'i).
  - Düğme, segment, arama alanı, simge karosu gibi küçük denetimlerin kendi yarıçapları (6-10px) bu kurala dahil değildir.
- **Anahtar** (`<Anahtar>`, `apple/Anahtar.tsx`): iOS toggle, 51×31, yeşil; gerçek `checkbox` (`role="switch"`), bir `<label>` satırının sağında kullanılır. Elle toggle yazılmaz.
- **Rozet** (`<Rozet renk>`): kapsül, renk %15 zemin + renkli yazı.
- **İlerleme halkası** (`<Halka deger renk boyut>`): Activity Rings benzeri SVG halka, yuvarlak uçlu.
- **İlerleme çubuğu**: 4px, kapsül.
- **Öneri kartı** (`OneriKarti`): üstte agent simgesi + ad + fikir + zaman, başlık ve tür rozeti, metin; bekleyen öneride altta macOS bildirimi gibi ayrı eylem şeridi (`hairline-t`, hafif `fill` zemin): solda kısa açıklama, sağda **Reddet** (gri) ve **Kabul et** (dolu), orta boy.
- **Markdown** (`BasitMarkdown`): başlık, liste, `>` alıntı (solda mavi çizgi, açık mavi zemin), `---` ayırıcı (hairline), tablo (ince çerçeve, büyük harfli başlık satırı, zebra satır, ilk sütun vurgulu).
- **Widget** (`<Widget>`): macOS widget görünümü — 20px yarıçap, `surface`, çok hafif gölge (0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.04)). Genel Bakış bir **widget ızgarası**dır (küçük 1×1, orta 2×1, büyük 2×2, geniş 4×1). Izgaradaki hücreler toplamı 4'ün katı olmalı (boş delik kalmaz); İş Sırası en altta geniş widget'tır.
- **Sayfa sekmeleri** (fikir detayı alt sayfaları): araç çubuğunun altında segment kontrol biçiminde gerçek bağlantılar.
- **Mobilde yapışkan alt öğeler** (ör. sohbet yazma kutusu) sekme çubuğunun üstünde durur: `bottom-[calc(52px+env(safe-area-inset-bottom))] lg:bottom-0`.
- **Boş durum**: ortada büyük gri SF benzeri simge, başlık, açıklama, tonlu düğme.
- **Sayfa yüklenirken** (`loading.tsx`): gri iskelet blokları.
- **Çalışıyor göstergesi**: macOS dönen çark (12 çubuklu spinner) ya da nabız gibi atan nokta.

## Hareket
- Sayfa geçişlerinde içerik 8px aşağıdan, 200ms `cubic-bezier(.2,.8,.2,1)` ile belirir. `prefers-reduced-motion` ise kapalı.
- Abartılı animasyon yok.

## Sayfa haritası (her biri ayrı sayfa)
| Yol | Sayfa |
|---|---|
| `/giris` | Giriş / ilk kurulum — ortada büyük uygulama simgesi, buzlu cam kart |
| `/` | Genel Bakış — widget ızgarası |
| `/fikirler` | Fikirler — Liste / Galeri segmenti, durum süzgeci, arama. Süzgeç ve arama yokken liste Hatırlatıcılar gibi durumlara göre gruplanır (Devam ediyor → Değerlendiriliyor → Ham fikir → Beklemede → Tamamlandı → İptal); satırda lg+ adım sayısı ve ilerleme çubuğu |
| `/fikirler/yeni` | Yeni fikir — sayfa biçiminde form (iOS "sheet" görünümü) |
| `/fikirler/[id]` | Fikir · Genel — özet, ilerleme halkası, durum, yapılacaklar |
| `/fikirler/[id]/pazar` | Fikir · Pazar — o fikrin araştırma raporları, "Şimdi araştır" |
| `/fikirler/[id]/gecmis` | Fikir · Geçmiş — zaman çizelgesi |
| `/fikirler/[id]/ayarlar` | Fikir · **Fikir Ayarları** (sekme adı genel Ayarlar'la karışmasın diye böyle) — solda bilgiler + klasör, sağda (lg+) iptal ve her zaman görünen **Fikri sil** kartı (`#sil`). Fikir Genel sayfasının sağ sütununda da "Bilgileri düzenle / Geçmiş / Fikri sil" satırları vardır |
| `/pazar` | Pazar Araştırması — tüm raporlar |
| `/pazar/[id]` | Rapor — pazar yerleri (neden seçildi), rakipler ve fiyatlar tablosu, riskler (risk puanı halkası), olmazsa olmaz özellikler, kaynaklar |
| `/oneriler` | Öneriler — gelen kutusu; Bekleyen / Kabul / Reddedilen segmenti |
| `/agentlar` | Agent'lar — 5 agent kartı, durum, son çalışma |
| `/agentlar/[id]` | Agent — lg+ solda yapışkan kimlik kartı (App Store ürün sayfası gibi), sağda bilgiler, işler, çalışma geçmişi |
| `/isler` | İş Sırası — agent işleri; Claude oturumu MCP üzerinden alır (ücretsiz düzen, bkz. UCRETSIZ-DUZEN.md) |
| `/ayarlar` | Ayarlar — iOS Settings tarzı gruplanmış liste: Hesap, Claude Bağlantısı (ücretsiz, MCP durumu), Pazar Araştırması (sıklık, saat), Hakkında. Geniş ekranda (`2xl`) solda macOS Sistem Ayarları gibi yapışkan bölüm dizini (renkli simge karolu satırlar), sağda 760px içerik |
