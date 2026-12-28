import fs from "node:fs";
import path from "node:path";
import os from "node:os";

/**
 * Fikre bağlı proje klasöründeki çıktılar (fotoğraf, video, bölüm önizlemesi, metin).
 * Yalnızca okunur; dosyalar yerinde kalır, panel sadece listeler ve gösterir.
 */

export type CiktiTuru = "resim" | "video" | "onizleme" | "belge";

export type Cikti = {
  /** Klasöre göre yol, "/" ayraçlı (ör. "bolumler/bolum-1.mp4"). */
  yol: string;
  ad: string;
  tur: CiktiTuru;
  boyut: number;
  /** Son değişiklik, ms. */
  zaman: number;
};

const UZANTILAR: Record<string, { tur: CiktiTuru; mime: string }> = {
  ".png": { tur: "resim", mime: "image/png" },
  ".jpg": { tur: "resim", mime: "image/jpeg" },
  ".jpeg": { tur: "resim", mime: "image/jpeg" },
  ".gif": { tur: "resim", mime: "image/gif" },
  ".webp": { tur: "resim", mime: "image/webp" },
  ".avif": { tur: "resim", mime: "image/avif" },
  ".bmp": { tur: "resim", mime: "image/bmp" },
  ".svg": { tur: "resim", mime: "image/svg+xml" },
  ".mp4": { tur: "video", mime: "video/mp4" },
  ".m4v": { tur: "video", mime: "video/mp4" },
  ".webm": { tur: "video", mime: "video/webm" },
  ".mov": { tur: "video", mime: "video/quicktime" },
  ".html": { tur: "onizleme", mime: "text/html; charset=utf-8" },
  ".htm": { tur: "onizleme", mime: "text/html; charset=utf-8" },
  ".md": { tur: "belge", mime: "text/plain; charset=utf-8" },
  ".txt": { tur: "belge", mime: "text/plain; charset=utf-8" },
};

const ATLANAN = new Set(["node_modules", ".git", ".next", "__pycache__", "$recycle.bin"]);
const EN_COK_DOSYA = 600;
const EN_DERIN = 4;

export function ciktiBilgisi(dosya: string) {
  return UZANTILAR[path.extname(dosya).toLowerCase()] ?? null;
}

/**
 * Fikrin kayıtlı klasör yolunu gerçek bir klasöre çevirir.
 * Mutlak yol değilse Masaüstü ve kullanıcı klasörüne göre denenir.
 */
export function klasorCoz(kayitli: string | null | undefined): string | null {
  const yol = (kayitli ?? "").trim().replace(/^["']|["']$/g, "");
  if (!yol) return null;
  const adaylar = path.isAbsolute(yol)
    ? [yol]
    : [
        path.join(os.homedir(), "OneDrive", "Masaüstü", yol),
        path.join(os.homedir(), "OneDrive", "Desktop", yol),
        path.join(os.homedir(), "Desktop", yol),
        path.join(os.homedir(), yol),
      ];
  for (const a of adaylar) {
    try {
      if (fs.statSync(a).isDirectory()) return path.resolve(a);
    } catch {
      /* yok */
    }
  }
  return null;
}

export function ciktilariListele(klasor: string): { dosyalar: Cikti[]; kesildi: boolean } {
  const dosyalar: Cikti[] = [];
  let kesildi = false;
  const gez = (dizin: string, derinlik: number) => {
    if (kesildi) return;
    let girdiler: fs.Dirent[];
    try {
      girdiler = fs.readdirSync(dizin, { withFileTypes: true });
    } catch {
      return;
    }
    for (const g of girdiler) {
      if (g.name.startsWith(".") || ATLANAN.has(g.name.toLowerCase())) continue;
      const tam = path.join(dizin, g.name);
      if (g.isDirectory()) {
        if (derinlik < EN_DERIN) gez(tam, derinlik + 1);
        continue;
      }
      if (!g.isFile()) continue;
      const bilgi = ciktiBilgisi(g.name);
      if (!bilgi) continue;
      if (dosyalar.length >= EN_COK_DOSYA) {
        kesildi = true;
        return;
      }
      try {
        const st = fs.statSync(tam);
        dosyalar.push({
          yol: path.relative(klasor, tam).split(path.sep).join("/"),
          ad: g.name,
          tur: bilgi.tur,
          boyut: st.size,
          zaman: st.mtimeMs,
        });
      } catch {
        /* okunamadı */
      }
    }
  };
  gez(klasor, 0);
  dosyalar.sort((a, b) => b.zaman - a.zaman);
  return { dosyalar, kesildi };
}

/**
 * Göreli yolu klasörün içinde kalacak şekilde mutlak yola çevirir.
 * Klasör dışına çıkan ("..") ya da desteklenmeyen uzantılı yollar için null döner.
 */
export function ciktiYolu(klasor: string, goreli: string): string | null {
  if (!goreli || goreli.includes("\0")) return null;
  const tam = path.resolve(klasor, goreli);
  const fark = path.relative(klasor, tam);
  if (!fark || fark.startsWith("..") || path.isAbsolute(fark)) return null;
  if (fark.split(path.sep).some((p) => p.startsWith("."))) return null;
  if (!ciktiBilgisi(tam)) return null;
  try {
    // Kısayol/bağlantı ile klasör dışına çıkılmasın.
    const gercek = fs.realpathSync(tam);
    const gercekKok = fs.realpathSync(klasor);
    const f2 = path.relative(gercekKok, gercek);
    if (!f2 || f2.startsWith("..") || path.isAbsolute(f2)) return null;
    if (!fs.statSync(gercek).isFile()) return null;
    return gercek;
  } catch {
    return null;
  }
}

export function boyutEtiketi(bayt: number) {
  if (bayt < 1024) return `${bayt} B`;
  if (bayt < 1024 * 1024) return `${(bayt / 1024).toFixed(0)} KB`;
  if (bayt < 1024 * 1024 * 1024) return `${(bayt / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  return `${(bayt / 1024 / 1024 / 1024).toFixed(2).replace(".", ",")} GB`;
}
