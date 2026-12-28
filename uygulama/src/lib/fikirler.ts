import "server-only";
import { db } from "./db";

export type Fikir = {
  id: number;
  baslik: string;
  aciklama: string;
  durum: string;
  etiketler: string;
  ilerleme_manuel: number | null;
  iptal_nedeni: string | null;
  klasor_yolu: string | null;
  github_repo: string | null;
  github_gonderim: string | null;
  proje_asama: string | null;
  olusturma: string;
  guncelleme: string;
  son_guncelleyen: string;
  adim_toplam: number;
  adim_biten: number;
};

export type Adim = { id: number; metin: string; bitti: number; sira: number; kaynak: string };
export type GecmisKaydi = { id: number; kaynak: string; mesaj: string; zaman: string };

export const ilerleme = (f: Pick<Fikir, "ilerleme_manuel" | "adim_toplam" | "adim_biten">) =>
  f.ilerleme_manuel ?? (f.adim_toplam ? Math.round((f.adim_biten / f.adim_toplam) * 100) : 0);

export const etiketListesi = (s: string) =>
  s.split(",").map((e) => e.trim()).filter(Boolean);

const SECIM = `
  SELECT f.*,
    (SELECT COUNT(*) FROM adimlar a WHERE a.fikir_id = f.id) AS adim_toplam,
    (SELECT COUNT(*) FROM adimlar a WHERE a.fikir_id = f.id AND a.bitti = 1) AS adim_biten
  FROM fikirler f`;

export function fikirleriGetir(kullaniciId: number): Fikir[] {
  return db
    .prepare(`${SECIM} WHERE f.kullanici_id = ? ORDER BY f.guncelleme DESC`)
    .all(kullaniciId) as Fikir[];
}

export function fikirGetir(kullaniciId: number, id: number): Fikir | null {
  return (
    (db.prepare(`${SECIM} WHERE f.kullanici_id = ? AND f.id = ?`).get(kullaniciId, id) as
      | Fikir
      | undefined) ?? null
  );
}

export function adimlariGetir(fikirId: number): Adim[] {
  return db
    .prepare("SELECT id, metin, bitti, sira, kaynak FROM adimlar WHERE fikir_id = ? ORDER BY sira, id")
    .all(fikirId) as Adim[];
}

export function gecmisiGetir(fikirId: number, limit = 50): GecmisKaydi[] {
  return db
    .prepare("SELECT id, kaynak, mesaj, zaman FROM gecmis WHERE fikir_id = ? ORDER BY id DESC LIMIT ?")
    .all(fikirId, limit) as GecmisKaydi[];
}

export function sonGecmis(kullaniciId: number, limit = 8) {
  return db
    .prepare(
      `SELECT g.id, g.kaynak, g.mesaj, g.zaman, f.id AS fikir_id, f.baslik
       FROM gecmis g JOIN fikirler f ON f.id = g.fikir_id
       WHERE f.kullanici_id = ? ORDER BY g.id DESC LIMIT ?`,
    )
    .all(kullaniciId, limit) as (GecmisKaydi & { fikir_id: number; baslik: string })[];
}

/** Bir fikirde değişiklik olduğunda geçmişe yazar ve güncelleme zamanını yeniler. */
export function kaydet(fikirId: number, mesaj: string, kaynak = "sen") {
  db.prepare("INSERT INTO gecmis (fikir_id, kaynak, mesaj) VALUES (?, ?, ?)").run(fikirId, kaynak, mesaj);
  db.prepare("UPDATE fikirler SET guncelleme = datetime('now'), son_guncelleyen = ? WHERE id = ?").run(
    kaynak,
    fikirId,
  );
}

export function ayarGetir(kullaniciId: number, anahtar: string, varsayilan: string): string {
  const r = db
    .prepare("SELECT deger FROM ayarlar WHERE kullanici_id = ? AND anahtar = ?")
    .get(kullaniciId, anahtar) as { deger: string } | undefined;
  return r?.deger ?? varsayilan;
}

export function ayarYaz(kullaniciId: number, anahtar: string, deger: string) {
  db.prepare(
    `INSERT INTO ayarlar (kullanici_id, anahtar, deger) VALUES (?, ?, ?)
     ON CONFLICT(kullanici_id, anahtar) DO UPDATE SET deger = excluded.deger`,
  ).run(kullaniciId, anahtar, deger);
}
