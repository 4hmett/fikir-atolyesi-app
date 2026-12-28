import { cookies } from "next/headers";
import { OTURUM_CEREZI, oturumCoz } from "@/lib/auth";
import { etkinlikYaz, hareketsizlikKontrol, hareketsizlikSuresiDk } from "@/lib/oturum";
import { db } from "@/lib/db";

/**
 * Panelin hareketsizlik nabzı. Gövde: `{ etkin: boolean }` — son nabızdan beri kullanıcı bir şey yaptıysa true.
 * Yanıt: `{ durum: "acik", kalanSn, sureDk, mesgul }` ya da süre dolduysa `{ durum: "kapandi" }`.
 */
export async function POST(req: Request) {
  const { k, token, neden } = await oturumCoz();
  if (!k || !token) {
    if (neden) (await cookies()).delete(OTURUM_CEREZI);
    return Response.json({ durum: "kapandi", neden: neden ?? "oturum-yok" }, { status: 401 });
  }
  let etkin = false;
  try {
    etkin = Boolean(((await req.json()) as { etkin?: unknown }).etkin);
  } catch {
    /* gövdesiz nabız */
  }
  if (etkin) etkinlikYaz(token);
  const o = db.prepare("SELECT token, kullanici_id, son_etkinlik FROM oturumlar WHERE token = ?").get(token) as
    | { token: string; kullanici_id: number; son_etkinlik: string | null }
    | undefined;
  const h = o ? hareketsizlikKontrol(o) : { kapandi: true, kalanSn: 0, mesgul: false };
  if (h.kapandi) {
    (await cookies()).delete(OTURUM_CEREZI);
    return Response.json({ durum: "kapandi", neden: "hareketsiz" }, { status: 401 });
  }
  return Response.json(
    { durum: "acik", kalanSn: h.kalanSn, sureDk: hareketsizlikSuresiDk(k.id), mesgul: h.mesgul },
    { headers: { "Cache-Control": "no-store" } },
  );
}
