import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { hareketsizlikKontrol } from "./oturum";

export const OTURUM_CEREZI = "fa_oturum";
const OTURUM_GUN = 30;

export type Kullanici = { id: number; kullanici_adi: string; ad: string };

export function sifreOzetle(sifre: string): string {
  const tuz = randomBytes(16).toString("hex");
  const ozet = scryptSync(sifre, tuz, 64).toString("hex");
  return `${tuz}:${ozet}`;
}

export function sifreDogru(sifre: string, kayit: string): boolean {
  const [tuz, ozet] = kayit.split(":");
  if (!tuz || !ozet) return false;
  const beklenen = Buffer.from(ozet, "hex");
  const gelen = scryptSync(sifre, tuz, 64);
  return beklenen.length === gelen.length && timingSafeEqual(beklenen, gelen);
}

/** Oturum anahtarı veritabanında düz durmaz: veritabanı ya da yedeği ele geçse bile oturum açılamaz. */
const tokenOzeti = (token: string) => createHash("sha256").update(token).digest("hex");

export function kullaniciVarMi(): boolean {
  const r = db.prepare("SELECT COUNT(*) AS n FROM kullanicilar").get() as { n: number };
  return r.n > 0;
}

export async function oturumAc(kullaniciId: number) {
  // Süresi bir günden uzun zaman önce dolmuş (ya da hareketsizlikten kapanmış) eski oturumları temizle.
  db.prepare("DELETE FROM oturumlar WHERE bitis < ?").run(new Date(Date.now() - 864e5).toISOString());
  const token = randomBytes(32).toString("hex");
  const bitis = new Date(Date.now() + OTURUM_GUN * 864e5);
  db.prepare("INSERT INTO oturumlar (token, kullanici_id, bitis, son_etkinlik) VALUES (?, ?, ?, ?)").run(
    tokenOzeti(token),
    kullaniciId,
    bitis.toISOString(),
    new Date().toISOString(),
  );
  (await cookies()).set(OTURUM_CEREZI, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.HTTPS === "1",
    path: "/",
    expires: bitis,
  });
}

export async function oturumKapat() {
  const c = await cookies();
  const token = c.get(OTURUM_CEREZI)?.value;
  if (token) db.prepare("DELETE FROM oturumlar WHERE token = ?").run(tokenOzeti(token));
  c.delete(OTURUM_CEREZI);
}

/**
 * Geçerli oturum ve kullanıcı. Hareketsizlik süresi dolmuşsa (ve arka planda iş yoksa) oturum burada kapanır;
 * `token` çerezin özetidir (veritabanındaki anahtar). `neden: "hareketsiz"` döner ki giriş sayfası bunu bildirebilsin.
 */
export async function oturumCoz(): Promise<{ k: Kullanici | null; token: string | null; neden: "hareketsiz" | null }> {
  const cerez = (await cookies()).get(OTURUM_CEREZI)?.value;
  const token = cerez ? tokenOzeti(cerez) : null;
  if (!token) return { k: null, token: null, neden: null };
  const r = db
    .prepare(
      `SELECT k.id, k.kullanici_adi, k.ad, o.son_etkinlik, o.bitis, o.kapanma_nedeni FROM oturumlar o
       JOIN kullanicilar k ON k.id = o.kullanici_id
       WHERE o.token = ?`,
    )
    .get(token) as
    | (Kullanici & { son_etkinlik: string | null; bitis: string; kapanma_nedeni: string | null })
    | undefined;
  if (!r) return { k: null, token: null, neden: null };
  if (r.kapanma_nedeni === "hareketsiz") return { k: null, token: null, neden: "hareketsiz" };
  if (r.bitis <= new Date().toISOString()) return { k: null, token: null, neden: null };
  const h = hareketsizlikKontrol({ token, kullanici_id: r.id, son_etkinlik: r.son_etkinlik });
  if (h.kapandi) return { k: null, token: null, neden: "hareketsiz" };
  return { k: { id: r.id, kullanici_adi: r.kullanici_adi, ad: r.ad }, token, neden: null };
}

export async function aktifKullanici(): Promise<Kullanici | null> {
  return (await oturumCoz()).k;
}

/** Giriş zorunlu sayfalar ve işlemler için. */
export async function girisGerekli(): Promise<Kullanici> {
  const { k, neden } = await oturumCoz();
  if (!k) redirect(neden ? `/giris?neden=${neden}` : "/giris");
  return k;
}
