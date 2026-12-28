import "server-only";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "./db";
import { kaydet, type Fikir } from "./fikirler";
import { klasorCoz } from "./ciktilar";

/** Türkçe başlıktan dosya/depo adı: "Animasyon Hikaye Oluşturma" → "animasyon-hikaye-olusturma". */
export function slug(metin: string, yedek = "proje"): string {
  const harf: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
  const s = metin
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (h) => harf[h] ?? h)
    .normalize("NFKD")
    .replace(/[^\x00-\x7f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return s || yedek;
}

/** Yeni projelerin açılacağı ana klasör: Masaüstü\PROJELER (yoksa oluşturulur). */
function projelerKoku(): string {
  const ev = os.homedir();
  const masaustu = [path.join(ev, "OneDrive", "Masaüstü"), path.join(ev, "OneDrive", "Desktop"), path.join(ev, "Desktop")].find(
    (p) => fs.existsSync(p),
  );
  return path.join(masaustu ?? ev, "PROJELER");
}

/**
 * Fikrin proje klasörü. Bağlı klasör varsa onu döndürür; yoksa Masaüstü\PROJELER altında
 * fikrin adıyla yeni bir klasör açar ve fikre bağlar.
 */
export function projeKlasoruHazirla(f: Fikir): { klasor: string; yeni: boolean } | { hata: string } {
  const mevcut = klasorCoz(f.klasor_yolu);
  if (mevcut) return { klasor: mevcut, yeni: false };
  if (f.klasor_yolu?.trim())
    return { hata: `Fikre bağlı klasör bulunamadı: ${f.klasor_yolu}. Fikir Ayarları’nda klasör yolunu düzelt ya da boşalt.` };
  const kok = projelerKoku();
  const ad = (f.baslik.replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim().slice(0, 80) || `Fikir ${f.id}`).replace(/[. ]+$/, "");
  let klasor = path.join(kok, ad);
  for (let i = 2; fs.existsSync(klasor) && fs.readdirSync(klasor).length > 0; i++) klasor = path.join(kok, `${ad} ${i}`);
  fs.mkdirSync(klasor, { recursive: true });
  db.prepare("UPDATE fikirler SET klasor_yolu = ? WHERE id = ?").run(klasor, f.id);
  kaydet(f.id, `Proje klasörü oluşturuldu: ${klasor}`);
  return { klasor, yeni: true };
}
