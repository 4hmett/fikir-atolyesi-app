import { db } from "@/lib/db";

/** Test kullanıcısı oluşturur, id'sini döner. */
export function kullaniciOlustur(ad = "test"): number {
  return Number(
    db.prepare("INSERT INTO kullanicilar (kullanici_adi, ad, sifre_ozeti) VALUES (?, ?, 'x')").run(ad, ad).lastInsertRowid,
  );
}

export function fikirOlustur(kid: number, baslik = "Deneme fikri"): number {
  return Number(db.prepare("INSERT INTO fikirler (kullanici_id, baslik) VALUES (?, ?)").run(kid, baslik).lastInsertRowid);
}
