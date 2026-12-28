# Fikir Atölyesi

İş fikirlerini kaydedip projeye dönüşene kadar takip eden, tamamen kendi bilgisayarında çalışan bir uygulama. İstersen Claude Code'a bağlanır, fikirlerin için araştırma yapar ve öneri çıkarır.

![Genel bakış](docs/genel-bakis.png)

> 🇬🇧 **In short:** A local-first idea and project tracker built with Next.js, SQLite and Electron. It optionally connects to Claude Code through its own MCP server. The interface is in Turkish.

## Neler yapıyor?

- **Fikir takibi:** Ham fikirden tamamlanana kadar durum, yapılacaklar, ilerleme yüzdesi ve değişiklik geçmişi
- **Pazar araştırması:** Rakipler, fiyatlar, riskler ve olması gereken özellikler
- **Öneriler:** Sen onaylamadan plana eklenmez
- **Projeye başla:** Sorular, plan, prototip ve geliştirme adımlarıyla ilerleyen akış
- **Çıktılar:** Proje klasöründeki görsel, video ve belgeleri uygulamada görme
- **Yedek:** Veritabanının günlük yedeği, son 14 gün saklanır
- **İki kullanım şekli:** Tarayıcıda ya da masaüstü uygulaması olarak

| Fikirler | Fikir sayfası |
|---|---|
| ![Fikirler](docs/fikirler.png) | ![Fikir sayfası](docs/fikir-detayi.png) |

Ekran görüntülerindeki fikirlerin hepsi örnektir.

## Kurulum

Node.js 24 gerekir. Uygulama Windows için geliştirildi.

```bash
cd uygulama
npm install
npm run dev
```

Tarayıcıda `http://127.0.0.1:3000` adresini aç. İlk açılışta kendi hesabını oluşturursun, hazır kullanıcı ya da şifre yoktur.

Windows'ta `Fikir Atölyesi'ni Başlat.cmd` dosyasına çift tıklamak da yeterli. Masaüstü penceresi için:

```bash
npm run masaustu
```

### Claude bağlantısı (isteğe bağlı)

Uygulama Claude olmadan da çalışır. Araştırma ve öneri özellikleri için bilgisayarında Claude Code'un kurulu ve oturumunun açık olması gerekir. Uygulama API anahtarı kullanmaz, API anahtarı ayarı görürse Claude'u başlatmaz. Yapılan işler Claude aboneliğinin kullanım hakkından düşer.

## Teknolojiler

| Parça | Kullanılan |
|---|---|
| Arayüz ve sunucu | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Veritabanı | SQLite (`node:sqlite`) |
| Masaüstü | Electron |
| Claude bağlantısı | MCP sunucusu (`uygulama/mcp`) |
| Testler | Vitest |

## Güvenlik ve gizlilik

- Sunucu yalnızca `127.0.0.1` adresinde çalışır, ağdaki başka cihazlara açılmaz.
- Şifreler `scrypt` ile, oturum anahtarları SHA-256 özetiyle saklanır.
- 5 hatalı denemeden sonra giriş 15 dakika kilitlenir. Hareketsiz kalınca oturum kendiliğinden kapanır.
- Uygulama yalnızca fikre bağladığın klasördeki desteklenen dosyaları gösterir, klasörün dışına çıkmaz.
- Veriler `uygulama/veri/` klasöründe tutulur ve Git'e eklenmez.
- Claude özelliklerini kullanırsan ilgili fikir ve proje bilgileri Claude'a gönderilir.

Bu uygulama kişisel kullanım içindir. İnternete açmadan önce HTTPS ve ek güvenlik ayarları gerekir.

## Testler

```bash
cd uygulama
npm test
```

57 test; giriş kilidi, oturum, yedekleme, iş sırası, ücret koruması ve GitHub'a gizli dosya gönderilmesini engelleyen kontrolleri kapsar.

## Nasıl geliştirildi?

Projeyi Claude Code'dan yararlanarak geliştirdim. Gereksinimler [GEREKSINIMLER.md](GEREKSINIMLER.md), tasarım ve teknik kararlar [uygulama/docs](uygulama/docs) içinde.
