// Fikir Atölyesi veritabanı şeması ve iş sırası yardımcıları.
// Hem Next sunucusu (src/lib/db.ts) hem MCP sunucusu (mcp/sunucu.mjs) bu dosyayı kullanır;
// şema yalnızca burada tanımlanır. Bağımlılığı yoktur (saf ESM).

/** Bağlantı ayarları: WAL (eşzamanlı okuma) ve kilit beklemesi (iki süreç aynı anda yazabilir). */
// busy_timeout önce gelir: WAL'a geçiş de kilit ister; aynı anda açan başka bir süreç (ör. derleme
// sırasında paralel çalışan işçiler, MCP sunucusu) varsa hemen "database is locked" yerine beklenir.
export const BAGLANTI_AYARLARI = "PRAGMA busy_timeout = 15000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;";

/** Tüm tablolar; her ifade IF NOT EXISTS olduğu için tekrar tekrar çalıştırılabilir. */
export const SEMA_SQL = `
  CREATE TABLE IF NOT EXISTS kullanicilar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_adi TEXT NOT NULL UNIQUE COLLATE NOCASE,
    ad TEXT NOT NULL,
    sifre_ozeti TEXT NOT NULL,
    olusturma TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS oturumlar (
    token TEXT PRIMARY KEY,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    bitis TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS fikirler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    baslik TEXT NOT NULL,
    aciklama TEXT NOT NULL DEFAULT '',
    durum TEXT NOT NULL DEFAULT 'fikir',
    etiketler TEXT NOT NULL DEFAULT '',
    ilerleme_manuel INTEGER,
    iptal_nedeni TEXT,
    klasor_yolu TEXT,
    olusturma TEXT NOT NULL DEFAULT (datetime('now')),
    guncelleme TEXT NOT NULL DEFAULT (datetime('now')),
    son_guncelleyen TEXT NOT NULL DEFAULT 'sen'
  );
  CREATE TABLE IF NOT EXISTS adimlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fikir_id INTEGER NOT NULL REFERENCES fikirler(id) ON DELETE CASCADE,
    metin TEXT NOT NULL,
    bitti INTEGER NOT NULL DEFAULT 0,
    sira INTEGER NOT NULL DEFAULT 0,
    kaynak TEXT NOT NULL DEFAULT 'sen',
    olusturma TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS gecmis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fikir_id INTEGER NOT NULL REFERENCES fikirler(id) ON DELETE CASCADE,
    kaynak TEXT NOT NULL DEFAULT 'sen',
    mesaj TEXT NOT NULL,
    zaman TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS ayarlar (
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    anahtar TEXT NOT NULL,
    deger TEXT NOT NULL,
    PRIMARY KEY (kullanici_id, anahtar)
  );
  CREATE INDEX IF NOT EXISTS ix_fikir_kullanici ON fikirler(kullanici_id);
  CREATE INDEX IF NOT EXISTS ix_adim_fikir ON adimlar(fikir_id);
  CREATE INDEX IF NOT EXISTS ix_gecmis_fikir ON gecmis(fikir_id);

  -- Pazar araştırmaları. JSON alanlar TEXT olarak saklanır.
  CREATE TABLE IF NOT EXISTS arastirmalar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fikir_id INTEGER NOT NULL REFERENCES fikirler(id) ON DELETE CASCADE,
    durum TEXT NOT NULL DEFAULT 'bekliyor',
    tetikleyen TEXT NOT NULL DEFAULT 'sen',
    model TEXT,
    baslangic TEXT NOT NULL DEFAULT (datetime('now')),
    bitis TEXT,
    ozet TEXT,
    risk_puani INTEGER,
    pazar_yerleri TEXT NOT NULL DEFAULT '[]',
    rakipler TEXT NOT NULL DEFAULT '[]',
    riskler TEXT NOT NULL DEFAULT '[]',
    ozellikler TEXT NOT NULL DEFAULT '[]',
    kaynaklar TEXT NOT NULL DEFAULT '[]',
    hata TEXT
  );
  CREATE INDEX IF NOT EXISTS ix_arastirma_fikir ON arastirmalar(fikir_id);

  -- Agent önerileri (fikir_id NULL ise sistemin kendisi için öneri).
  CREATE TABLE IF NOT EXISTS oneriler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    fikir_id INTEGER REFERENCES fikirler(id) ON DELETE CASCADE,
    agent TEXT NOT NULL,
    tur TEXT NOT NULL,
    baslik TEXT NOT NULL,
    metin TEXT NOT NULL DEFAULT '',
    durum TEXT NOT NULL DEFAULT 'bekliyor',
    olusturma TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS ix_oneri_kullanici ON oneriler(kullanici_id, durum);

  -- Her agent çalışmasının kaydı.
  CREATE TABLE IF NOT EXISTS agent_calismalari (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    agent TEXT NOT NULL,
    fikir_id INTEGER REFERENCES fikirler(id) ON DELETE SET NULL,
    durum TEXT NOT NULL DEFAULT 'calisiyor',
    baslangic TEXT NOT NULL DEFAULT (datetime('now')),
    bitis TEXT,
    ozet TEXT,
    hata TEXT
  );
  CREATE INDEX IF NOT EXISTS ix_calisma_kullanici ON agent_calismalari(kullanici_id, agent);

  -- İş sırası: ücretli API kapalıyken agent işleri burada bekler; Claude oturumları MCP ile alır.
  CREATE TABLE IF NOT EXISTS is_kuyrugu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    agent TEXT NOT NULL,
    tur TEXT NOT NULL,
    fikir_id INTEGER REFERENCES fikirler(id) ON DELETE CASCADE,
    tetikleyen TEXT NOT NULL DEFAULT 'sen',
    durum TEXT NOT NULL DEFAULT 'bekliyor',
    olusturma TEXT NOT NULL DEFAULT (datetime('now')),
    alinma TEXT,
    bitis TEXT,
    sonuc TEXT
  );
  CREATE INDEX IF NOT EXISTS ix_is_kullanici ON is_kuyrugu(kullanici_id, durum);
  CREATE INDEX IF NOT EXISTS ix_is_fikir ON is_kuyrugu(fikir_id);

  -- Panelden başlatılan Claude Code çalışmaları (aboneliğle, API anahtarı olmadan).
  CREATE TABLE IF NOT EXISTS claude_gorevleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    tur TEXT NOT NULL,                 -- 'isler' (bekleyen işler) | 'serbest' (kullanıcının yazdığı görev)
    komut TEXT NOT NULL,
    tetikleyen TEXT NOT NULL DEFAULT 'sen',
    durum TEXT NOT NULL DEFAULT 'calisiyor', -- calisiyor | tamam | hata | durduruldu
    baslangic TEXT NOT NULL DEFAULT (datetime('now')),
    bitis TEXT,
    etkinlik TEXT,                     -- Claude'un o an yaptığı şey (canlı gösterim)
    sonuc TEXT,
    hata TEXT
  );
  CREATE INDEX IF NOT EXISTS ix_claude_gorev ON claude_gorevleri(kullanici_id, id);

  -- Hatalı giriş denemeleri (kaba kuvvet denemelerine karşı geçici kilit).
  CREATE TABLE IF NOT EXISTS giris_denemeleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_adi TEXT NOT NULL,
    zaman TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS ix_giris_deneme ON giris_denemeleri(kullanici_adi, zaman);
`;

/**
 * Sonradan eklenen sütunlar (CREATE TABLE IF NOT EXISTS var olan tabloya sütun eklemez).
 * Her açılışta güvenle çalıştırılabilir.
 */
/**
 * Şemayı kurar ve eksik sütunları ekler. Tek bir yazma işleminde (BEGIN IMMEDIATE) yapılır:
 * aynı anda açan süreçler sırayla bekler, biri yarıda kalırsa değişiklik yarım kalmaz.
 */
export function semaKur(db) {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(SEMA_SQL);
    semaGuncelle(db);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function semaGuncelle(db) {
  const ekle = (tablo, sutun, tanim) => {
    const var_ = db.prepare(`PRAGMA table_info(${tablo})`).all().some((c) => c.name === sutun);
    if (!var_) db.exec(`ALTER TABLE ${tablo} ADD COLUMN ${sutun} ${tanim}`);
  };
  // Claude konuşmaları: oturum_id ile aynı Claude oturumu sürdürülür; konusma_id ilk mesajın id'sidir.
  ekle("claude_gorevleri", "oturum_id", "TEXT");
  ekle("claude_gorevleri", "konusma_id", "INTEGER");
  // Çalışan Claude sürecinin numarası: "hâlâ çalışıyor mu?" sorusu belleğe değil sürece bakılarak cevaplanır.
  ekle("claude_gorevleri", "pid", "INTEGER");
  db.exec("CREATE INDEX IF NOT EXISTS ix_claude_konusma ON claude_gorevleri(konusma_id)");
  // Fikre özel sohbetler ve "Projeye başla" çalışmaları hangi fikre ait.
  ekle("claude_gorevleri", "fikir_id", "INTEGER");
  // Claude'un çalıştığı klasör (yanıtlar aynı klasörde sürdürülür).
  ekle("claude_gorevleri", "cwd", "TEXT");
  // Ücretli API sistemden kaldırıldı: eski sürümlerden kalmış API anahtarı ve API model seçimleri silinir.
  db.exec(
    "DELETE FROM ayarlar WHERE anahtar IN ('anthropic_api_key', 'varsayilan_model') OR anahtar LIKE 'model\\_%' ESCAPE '\\'",
  );
  db.exec("CREATE INDEX IF NOT EXISTS ix_claude_fikir ON claude_gorevleri(fikir_id, id)");
  // Proje: GitHub deposu (sahip/ad), son gönderim zamanı ve proje aşaması (sorular | plan | prototip | gelistirme).
  ekle("fikirler", "github_repo", "TEXT");
  ekle("fikirler", "github_gonderim", "TEXT");
  ekle("fikirler", "proje_asama", "TEXT");
  // Hareketsizlikte otomatik çıkış: oturumun son kullanıcı (ya da arka plan iş) etkinliği, ISO zaman.
  ekle("oturumlar", "son_etkinlik", "TEXT");
  // Oturum hareketsizlikten kapandıysa 'hareketsiz' (giriş sayfası nedenini bildirebilsin diye satır bir süre tutulur).
  ekle("oturumlar", "kapanma_nedeni", "TEXT");
  // Kabul edilen sistem önerileri Claude Code'da uygulanınca işaretlenir.
  ekle("oneriler", "uygulanma", "TEXT");
  ekle("oneriler", "uygulama_notu", "TEXT");
}

/** İş türü → işi yapan agent. */
export const IS_AGENTI = Object.freeze({ arastirma: "pazar", fikir_onerisi: "kontrol", sistem_onerisi: "sistem" });

/** İş türlerinin okunur adı (geçmiş kayıtlarında kullanılır). */
export const IS_TURU_AD = Object.freeze({
  arastirma: "Pazar araştırması",
  fikir_onerisi: "Öneri hazırlama",
  sistem_onerisi: "Sistem önerisi",
});

/** `alindi` durumunda bu süreden uzun kalan iş yeniden `bekliyor` sayılır. */
export const ALINDI_ZAMAN_ASIMI = "-2 hours";

/**
 * Görünen (etkin) durum: 2 saatten uzun `alindi` kalmış iş `bekliyor` sayılır.
 * Tablo takma adı `k` ile kullanılır.
 */
export const ETKIN_DURUM_SQL = `CASE WHEN k.durum = 'alindi' AND (k.alinma IS NULL OR k.alinma < datetime('now', '${ALINDI_ZAMAN_ASIMI}')) THEN 'bekliyor' ELSE k.durum END`;

/**
 * İşi sıraya ekler. Aynı (kullanıcı, tür, fikir) için açık (bekliyor/alindi) iş varsa yenisini eklemez.
 * @param {{ prepare(sql: string): { get(...a: unknown[]): unknown; run(...a: unknown[]): { lastInsertRowid: number | bigint } } }} db
 * @param {number} kid
 * @param {"arastirma" | "fikir_onerisi" | "sistem_onerisi"} tur
 * @param {number | null} fikirId
 * @param {string} tetikleyen
 * @returns {{ id: number; yeni: boolean }}
 */
export function isKuyrugunaEkle(db, kid, tur, fikirId, tetikleyen) {
  const mevcut = /** @type {{ id: number } | undefined} */ (
    fikirId == null
      ? db
          .prepare(
            "SELECT id FROM is_kuyrugu WHERE kullanici_id = ? AND tur = ? AND fikir_id IS NULL AND durum IN ('bekliyor', 'alindi') LIMIT 1",
          )
          .get(kid, tur)
      : db
          .prepare(
            "SELECT id FROM is_kuyrugu WHERE kullanici_id = ? AND tur = ? AND fikir_id = ? AND durum IN ('bekliyor', 'alindi') LIMIT 1",
          )
          .get(kid, tur, fikirId)
  );
  if (mevcut) return { id: mevcut.id, yeni: false };
  const r = db
    .prepare("INSERT INTO is_kuyrugu (kullanici_id, agent, tur, fikir_id, tetikleyen) VALUES (?, ?, ?, ?, ?)")
    .run(kid, IS_AGENTI[tur], tur, fikirId, tetikleyen);
  return { id: Number(r.lastInsertRowid), yeni: true };
}
