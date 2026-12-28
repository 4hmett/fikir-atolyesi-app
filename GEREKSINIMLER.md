# Fikir Atölyesi — Gereksinimler

> Bu dosya sistemin ne yapması gerektiğini tutar. Yeni istekler geldikçe güncellenir.
> Son güncelleme: 2 Aralık 2026

---

## 1. Amaç

Aklıma gelen iş fikirlerini kaydettiğim, başladığım projeleri takip ettiğim ve yapay zeka agent'larının fikirleri araştırıp geliştirdiği bir sistem.

Sistem şunları takip etmeli:
- Fikrin hangi aşamada olduğu (ham fikir, değerlendiriliyor, devam ediyor, beklemede, tamamlandı, iptal)
- Projenin yüzde kaç ilerlediği
- İptal edilen ya da hiç başlanmayan fikirler ve neden iptal edildikleri
- Yapılacaklar ve yapılanlar

Sistem Claude ile entegre çalışmalı. Gelişmeleri ve yapılacakları Claude işleyebilmeli, ben de her şeyi elle değiştirebilmeliyim. Claude ilerleyen süreçte projelerim için öneri sunmalı.

---

## 2. Kullanıcı hesapları

- Sisteme kullanıcı adı ve şifre ile giriş yapılır.
- Şu an tek kullanıcı benim, ama yapı birden fazla kullanıcıyı destekleyecek şekilde kurulmalı.
- Giriş yapmadan hiçbir sayfa ve veri görünmemeli.

### Çalışma ortamı
- Sistem şimdilik **yalnızca benim bilgisayarımda** çalışacak.
- İleride uzaktan ya da başka cihazdan değişiklik yapmak istediğimde **canlıya alınabilecek** şekilde kurulmalı.
  - Veritabanı, ayarlar ve giriş sistemi baştan sunucuya taşınabilir olmalı.
  - Canlıya geçişte kodun baştan yazılması gerekmemeli.
- Sistem **hem tarayıcıda hem de masaüstü uygulaması olarak** açılabilmeli.
  - Masaüstü uygulaması bilgisayarda simgeyle açılır, ayrıca tarayıcı açmak gerekmez.
  - İki yol da aynı veriyi kullanır; birinde yapılan değişiklik diğerinde görünür.

---

## 3. Arayüz

İlk kalıp yeterince anlaşılır ve profesyonel değildi. Yeni arayüz:

- **Daha sade, net ve profesyonel** görünmeli.
- **Apple tarzı tasarım:** macOS / iOS arayüz dili kullanılmalı. Özellikle düğmeler ve logo Apple tasarım çizgisinde olmalı (yuvarlatılmış kare uygulama simgesi, sistem renkleri, segment kontrolleri, gruplanmış listeler, büyük başlıklar, yarı saydam kenar çubuğu).
- Basit ve “klasik yapay zeka tasarımı” görünümünden uzak, **profesyonel** olmalı.
- **Tek ekran değil, ayrı sayfalar:** Her bölüm (genel bakış, fikirler, fikir detayı ve alt sayfaları, pazar araştırması, öneriler, agent'lar, ayarlar) kendi sayfasında, kendi düzeniyle açılmalı.
- **Agent'lar aktif kullanılmalı:** Tanımlanan agent'lar yalnızca listede durmamalı; sistem içinde gerçekten çalışmalı ve sistemi geliştirirken de kullanılmalı.
- **Genel takip ekranı (ana sayfa):** Tüm fikir ve projeleri tek bakışta özet olarak gösterir.
- **Ayrı sayfalar:** Her bölüm kendi sayfasında, net ve düzenli olmalı. Her şey tek ekrana sıkıştırılmamalı.

Planlanan sayfalar (taslak, netleştirilecek):

| Sayfa | İçerik |
|---|---|
| Giriş | Kullanıcı adı ve şifre |
| Genel bakış | Tüm fikirlerin durum özeti, ilerlemeler, bekleyen öneriler |
| Fikirler | Tüm fikirlerin listesi, filtreleme ve arama |
| Fikir detayı | Tek bir fikrin açıklaması, ilerleme, yapılacaklar, geçmiş ve **"Projeye başla"** düğmesi |
| Proje planı | Başlatılan projenin aşamaları, yapılacak işler, nerede olduğum, yüzde kaç ilerlediğim |
| Sorular | Claude'un plan çıkarmadan önce bana sorduğu sorular ve verdiğim yanıtlar |
| Pazar araştırması | Rakipler, fiyatlar, riskler, olması gereken özellikler |
| Agent'lar | Agent'ların ne üzerinde çalıştığı, ne ürettiği |
| Öneriler | Agent'lardan gelen, onay bekleyen öneriler |
| Ayarlar | Ayrı ve sade bir sayfa: pazar takibi sıklığı, yapay zeka bağlantıları, hesap ve şifre |

### Ayarlar sayfası
- Ayarlar diğer sayfalarla karışmadan **ayrı bir yerde** durmalı.
- Burada değiştirilebilecekler:
  - Pazar yeri araştırmasının ne sıklıkla yapılacağı (varsayılan: günlük)
  - Bağlı yapay zeka modelleri (bkz. 5. bölüm)
  - Kullanıcı bilgileri ve şifre

---

## 3.5 "Projeye başla" akışı

Her fikrin sayfasında bir **"Projeye başla"** düğmesi olur. Bu düğmeye bastığımda:

1. **Araştırma:** Claude projeyi iyice araştırır (pazar araştırması sonuçları dahil).
2. **Sorular:** Plan çıkarmak için gerekli bilgi eksikse bunu bana sorar.
   - Sorular sistemde görünür, yanıtlarımı sistem üzerinden veririm.
   - Tüm gerekli yanıtlar gelmeden plan çıkarılmaz.
3. **Plan:** Yanıtlarıma göre projeye özel bir plan çıkarır:
   - Aşamalar ve her aşamadaki yapılacak işler
   - İşlerin sırası
4. **Takip:** Proje başladıktan sonra Claude:
   - Projenin neresinde olduğumu,
   - Yüzde kaç ilerlediğimi,
   - Sıradaki işleri
   plan üzerinde günceller.

Bunların hepsini sistem üzerinden (Proje planı sayfası) görürüm. Planı ve işleri ben de elle değiştirebilirim.

> Not: Bu akış projelerimi **planlar ve takip eder**, projelerin kodunu yazmaz. Frontend ve Backend agent'ları yalnızca bu sistemi düzenler (bkz. 4.3, 4.4).

---

## 4. Agent'lar

Sistem birbiriyle entegre çalışan birden fazla yapay zeka agent'ı içerir.

### 4.1 Kontrol (Orkestratör) Agent'ı
- Diğer tüm agent'ları yönetir, onlara görev ve komut verir.
- Agent'ların birbiriyle entegre çalışmasını sağlar.
- Hangi fikir için hangi agent'ın çalışacağına karar verir.
- Agent'ların çıktılarını toplayıp bana sunar.

### 4.2 Pazar Araştırma ve Öneri Agent'ı
Sisteme bir fikir yazdığımda:
- Fikri pazar yerlerinde araştırır ve takip eder.
- Rakiplerin sunduğu ücretleri çıkarır.
- Pazar yerini araştırır.
- Risk oranlarını takip eder.
- Rakiplerin sistemlerinde olan ve bende de kesin olması gereken özellikleri listeler.
- Bunlara göre öneri yapar.

**Nerede araştıracağına kendisi karar verir:**
- Araştırılacak yerler sabit bir liste değildir.
- Agent yazdığım fikri yorumlar ve o fikirle ilgili pazar yerlerinin nereler olduğuna kendisi karar verir.
- Bu bir web sitesi, bir satış pazarı (ör. e-ticaret platformu), bir uygulama mağazası ya da sektöre özel bir platform olabilir.
- Hangi pazar yerlerini neden seçtiğini araştırma sonucunda belirtir.

**Takip sıklığı:**
- Pazar takibi şimdilik **günde bir kez** otomatik yapılır.
- İstediğim an **elle, anlık olarak** da başlatabilirim (ör. fikir sayfasında "Şimdi araştır" düğmesi).
- Takip sıklığı Ayarlar sayfasından değiştirilebilir.

### 4.3 Frontend (Tasarım) Agent'ı
- **Gerçek kod yazar**, yalnızca tasarım ya da plan çıkarmaz.
- Sistemin ön yüzünü (arayüzünü) profesyonel bir tasarımla bu agent yazar.
- **Kapsam:** Yalnızca Fikir Atölyesi sisteminin kendisi. Fikirlerimden doğan projelerin kodunu yazmaz.

### 4.4 Backend Agent'ı
- **Gerçek kod yazar.**
- Sistemin arka yüzünü (veritabanı, giriş, agent bağlantıları, zamanlanmış görevler) profesyonel ve sorunsuz çalışacak şekilde bu agent yazar.
- **Kapsam:** Yalnızca Fikir Atölyesi sisteminin kendisi. Fikirlerimden doğan projelerin kodunu yazmaz.

### 4.5 Sistem Geliştirme Agent'ı
- Fikir Atölyesi sisteminin kendisini geliştirmek için fikir üretir.
- Sistemin nasıl daha profesyonel görüneceğine dair öneriler çıkarır.
- Ürettiği fikirleri Kontrol Agent'ına gönderir.
- Sistemi kurarken de kullanılır.

### Agent'lar arası akış (taslak)

```
FİKİRLER İÇİN
Ben ──► Fikir yazarım
          │
          ▼
   Kontrol Agent'ı ──► Pazar Araştırma Agent'ı ──► rakipler, fiyatlar, riskler, özellikler
          │
          ▼
   Sonuçlar ve öneriler ──► Ben onaylarım / reddederim
          │
          ▼  ("Projeye başla")
   Claude projeyi araştırır ──► eksik bilgi varsa bana sorar ──► ben yanıtlarım
          │
          ▼
   Proje planı (aşamalar, işler) ──► Claude ilerlemeyi ve nerede olduğumu günceller

SİSTEMİN KENDİSİ İÇİN
Sistem Geliştirme Agent'ı ──► iyileştirme fikirleri ──► Kontrol Agent'ı
                                                            │
                                    ┌───────────────────────┴──────┐
                                    ▼                              ▼
                             Frontend Agent'ı              Backend Agent'ı
                             (arayüz kodu)                 (arka yüz kodu)
```

---

## 5. Claude entegrasyonu

- Sistem Claude ile entegre çalışır.
- Claude fikir ekleyebilir, ilerlemeyi güncelleyebilir, yapılacakları işleyebilir, öneri bırakabilir.
- Ben de aynı şeyleri arayüzden elle değiştirebilirim.
- Her değişiklikte kimin yaptığı (ben / Claude / hangi agent) kaydedilir.
- Agent önerileri ben onaylamadan plana girmez.

### Projelerde çalışırken otomatik durum güncelleme
Projelerimi şimdilik Claude üzerinden geliştiriyorum. Claude bir projede çalışırken durumunu sisteme işleyebilmeli.

**Şart 1 — Sistemin Claude'a bağlanması**
- Sistem bir **MCP sunucusu** olarak Claude Code'a bir kez tanımlanır (kullanıcı düzeyinde, tüm projelerde geçerli).
- Böylece hangi proje klasöründe çalışırsam çalışayım Claude sisteme erişebilir.

**Şart 2 — Projenin klasörüyle eşleştirilmesi**
- Sistemde her projenin bir **klasör yolu** alanı olur (ör. `Masaüstü\Örnek Proje`).
- Claude o klasörde çalışırken hangi projeyi güncelleyeceğini buradan bilir.

**Claude'un yapacakları**
- Proje klasörünü (dosyalar, git geçmişi) plan adımlarıyla karşılaştırır, biten adımları işaretler, ilerleme yüzdesini günceller.
- Her çalışma oturumunun sonunda yapılanları ve sıradaki işi sisteme not olarak yazar.
- Yaptığı her değişiklik geçmişte "Claude" olarak görünür, ben düzeltebilirim.

**Sınır**
- Kod dışı ilerlemeyi (görüşmeler, satışlar, anlaşmalar) Claude göremez; bunları ben söylerim ya da elle girerim.

### Ücret
- Sistem üzerinden **kesinlikle hiçbir ücret ödenmeyecek**.
- Ücretli Claude API kullanılmaz; arayüzden açılamaz.
- Agent işleri (pazar araştırması, öneriler, sistem önerileri) bir **iş sırasına** eklenir. Claude, mevcut aboneliğimle çalışan bir oturumda MCP üzerinden bu işleri alır, yapar ve sonuçları sisteme yazar.
- Ayarlanan sıklıkta (ör. günlük) zamanlayıcı araştırmaları sıraya ekler; sıradaki işler bir sonraki Claude oturumunda yapılır.

### Başka yapay zekalar
- Sistem şimdilik **yalnızca Claude** ile çalışır.
- İleride başka yapay zeka modellerini de bağlayabilmeliyim.
  - Bu yüzden agent'lar belirli bir modele sıkı sıkıya bağlı yazılmamalı; model bağlantısı değiştirilebilir bir katman olmalı.
  - Yeni bir model Ayarlar sayfasından eklenebilmeli ve hangi agent'ın hangi modeli kullanacağı seçilebilmeli.

---

## 6. Açık sorular

Netleşmesi gerekenler:

1. ~~Sistem nerede çalışacak?~~ → Yanıtlandı, bkz. 2. bölüm "Çalışma ortamı".
2. ~~Pazar araştırması hangi pazar yerlerini kapsayacak?~~ → Yanıtlandı, bkz. 4.2 (agent fikre göre kendisi karar verir).
3. ~~Pazar takibi ne sıklıkla?~~ → Yanıtlandı, bkz. 4.2 ve Ayarlar sayfası.
4. ~~Frontend ve Backend agent'ları gerçek kod mu yazacak?~~ → Evet, bkz. 4.3 ve 4.4.
5. ~~Hangi yapay zeka?~~ → Şimdilik Claude, ileride başkaları, bkz. 5. bölüm.
6. ~~Frontend ve Backend agent'ları projelerin kodunu da yazacak mı?~~ → Hayır, yalnızca bu sistemi, bkz. 4.3 ve 4.4.

---

## 7. Notlar

_Yeni istekler bu bölüme ve ilgili başlıklara eklenecek._
