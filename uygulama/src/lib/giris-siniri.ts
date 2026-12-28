import "server-only";
import { db } from "./db";

/** Bu kadar hatalı denemeden sonra giriş geçici olarak kilitlenir. */
export const EN_FAZLA_DENEME = 5;
/** Kilit süresi; denemeler de bu pencere içinde sayılır. */
export const KILIT_DK = 15;

const anahtar = (kullaniciAdi: string) => kullaniciAdi.trim().toLowerCase();

/** Kilitliyse kalan dakika (en az 1), değilse null. */
export function girisKilidi(kullaniciAdi: string): number | null {
  const r = db
    .prepare(
      `SELECT COUNT(*) AS n, MIN(zaman) AS ilk FROM (
         SELECT zaman FROM giris_denemeleri
         WHERE kullanici_adi = ? AND zaman >= datetime('now', ?)
         ORDER BY zaman DESC LIMIT ?
       )`,
    )
    .get(anahtar(kullaniciAdi), `-${KILIT_DK} minutes`, EN_FAZLA_DENEME) as { n: number; ilk: string | null };
  if (r.n < EN_FAZLA_DENEME || !r.ilk) return null;
  // Kilit, pencere içindeki son EN_FAZLA_DENEME denemenin en eskisinden KILIT_DK sonra açılır.
  const acilis = Date.parse(r.ilk.replace(" ", "T") + "Z") + KILIT_DK * 60_000;
  return Math.max(1, Math.ceil((acilis - Date.now()) / 60_000));
}

export function hataliGirisYaz(kullaniciAdi: string) {
  db.prepare("INSERT INTO giris_denemeleri (kullanici_adi) VALUES (?)").run(anahtar(kullaniciAdi));
  // Tablo büyümesin.
  db.prepare("DELETE FROM giris_denemeleri WHERE zaman < datetime('now', '-1 day')").run();
}

export function basariliGiris(kullaniciAdi: string) {
  db.prepare("DELETE FROM giris_denemeleri WHERE kullanici_adi = ?").run(anahtar(kullaniciAdi));
}
