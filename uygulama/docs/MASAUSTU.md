# Masaüstü uygulaması

Kullanıcı isteği: Sistem tarayıcıda açılabilsin ama aynı zamanda masaüstü simgesiyle açılan bir uygulama olsun. İkisi aynı veriyi kullanır. Ücret yok (ücretsiz düzen geçerli).

## Mimari
- **Electron** sarmalayıcı, `masaustu/` klasöründe (`main.cjs`, `preload.cjs`, simgeler).
- Uygulama açılınca:
  1. Tek örnek kilidi (ikinci kez açılırsa var olan pencere öne gelir).
  2. Sistem `http://localhost:3000`'de zaten çalışıyorsa (tarayıcı sürümü açıksa) ona bağlanır.
  3. Çalışmıyorsa sistemdeki `node` ile üretim sunucusunu başlatır (`next start -p 3000`, çalışma dizini `uygulama/`). Electron'un kendi Node'u kullanılmaz (`node:sqlite` için Node 24 gerekli).
  4. Sunucu hazır olana kadar pencerede uygulama simgeli sade bir "Açılıyor…" ekranı.
  5. Pencere kapanınca, sunucuyu uygulama başlattıysa onu da kapatır (Windows'ta süreç ağacıyla birlikte).
- Üretim derlemesi yoksa ya da kaynak kod derlemeden yeniyse açılışta `next build` çalışır (bekleme ekranında "İlk açılış hazırlanıyor…").
- Hata olursa (node yok, port dolu ve başka bir uygulama, derleme hatası) pencerede anlaşılır Türkçe hata + "Tekrar dene".
- Dış bağlantılar (http/https, localhost dışı) varsayılan tarayıcıda açılır.

## Pencere
- Boyut 1280×820, en küçük 960×640; son boyut/konum hatırlanır.
- Windows'ta `titleBarStyle: "hidden"` + `titleBarOverlay` (yükseklik 44px, renk açık/koyu temaya göre: açıkta #F5F5F7 zemin / #1D1D1F simge, koyuda #000000 / #F5F5F7). Tema değişince overlay rengi güncellenir (`nativeTheme`).
- Preload: `document.documentElement.dataset.masaustu = "1"` ve `window.masaustu = { platform: process.platform, surum }` (contextBridge).

## Ön yüz sözleşmesi (masaüstü modunda, `html[data-masaustu="1"]`)
- Üstte 44px'lik pencere başlık alanı: sürüklenebilir (`-webkit-app-region: drag`), sağdaki ~140px Windows pencere düğmelerine ayrılır.
- Kenar çubuğu ve araç çubuğu bu alanın altından başlar ya da araç çubuğu bu alanla birleşir (macOS "unified toolbar" görünümü). Düğmeler, bağlantılar, giriş alanları `-webkit-app-region: no-drag`.
- Giriş sayfasında da üst 44px sürüklenebilir.
- Tarayıcı sürümünde hiçbir şey değişmez.

## Kurulum
- `npm run masaustu` — geliştirme amaçlı çalıştırma.
- `npm run masaustu:kisayol` — masaüstüne ve Başlat menüsüne "Fikir Atölyesi" kısayolu (uygulama simgesiyle) oluşturur.
- Simge: `masaustu/simge.ico` (256/128/64/48/32/16), TASARIM.md'deki squircle gradyan uygulama simgesiyle aynı.
