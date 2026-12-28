import "server-only";
import fs from "node:fs";
import path from "node:path";
import { db, VERI_KLASORU } from "./db";

/** Kaç günlük yedek tutulur; daha eskileri silinir. */
export const YEDEK_SAYISI = 14;

export type Yedek = { ad: string; tarih: string; boyut: number };

const AD = /^fikir-atolyesi-(\d{4}-\d{2}-\d{2})\.db$/;

export const yedekKlasoru = () => path.join(VERI_KLASORU, "yedek");

/** Bilgisayarın saatine göre YYYY-AA-GG. */
export function yerelTarih(t: Date): string {
  const iki = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}

/** Yedekler, en yenisi önce. */
export function yedekleriListele(): Yedek[] {
  const k = yedekKlasoru();
  if (!fs.existsSync(k)) return [];
  return fs
    .readdirSync(k)
    .map((ad) => ({ ad, m: AD.exec(ad) }))
    .filter((x): x is { ad: string; m: RegExpExecArray } => x.m !== null)
    .map(({ ad, m }) => ({ ad, tarih: m[1], boyut: fs.statSync(path.join(k, ad)).size }))
    .sort((a, b) => b.tarih.localeCompare(a.tarih));
}

/** En yeni YEDEK_SAYISI yedek kalır. */
function eskileriSil() {
  for (const y of yedekleriListele().slice(YEDEK_SAYISI)) {
    try {
      fs.unlinkSync(path.join(yedekKlasoru(), y.ad));
    } catch {
      // Kilitliyse bir sonraki yedekte yeniden denenir.
    }
  }
}

/**
 * Veritabanının o günkü yedeğini alır (aynı gün varsa üzerine yazar).
 * VACUUM INTO açık bağlantıdan tutarlı bir kopya çıkarır; önce geçici dosyaya yazılır,
 * sonra yerine taşınır, böylece yarım yedek kalmaz.
 */
export function yedekAl(simdi = new Date()): Yedek {
  const k = yedekKlasoru();
  fs.mkdirSync(k, { recursive: true });
  const tarih = yerelTarih(simdi);
  const ad = `fikir-atolyesi-${tarih}.db`;
  const hedef = path.join(k, ad);
  const gecici = path.join(k, `.${ad}.${process.pid}.tmp`);
  fs.rmSync(gecici, { force: true });
  db.exec(`VACUUM INTO '${gecici.replaceAll("'", "''")}'`);
  fs.renameSync(gecici, hedef);
  eskileriSil();
  return { ad, tarih, boyut: fs.statSync(hedef).size };
}

/** Bugünün yedeği yoksa alır. Aldıysa yedeği, zaten varsa null döner. */
export function gunlukYedek(simdi = new Date()): Yedek | null {
  const tarih = yerelTarih(simdi);
  if (yedekleriListele().some((y) => y.tarih === tarih)) return null;
  return yedekAl(simdi);
}
