import { aktifKullanici } from "@/lib/auth";
import { calisanGorev } from "@/lib/claude-gorev";

/** Panelin Claude çalışırken sorduğu canlı durum: çalışıyor mu, o an ne yapıyor. */
export async function GET() {
  const k = await aktifKullanici();
  if (!k) return Response.json({ hata: "Giriş gerekli." }, { status: 401 });
  const g = calisanGorev(k.id);
  return Response.json(
    { calisiyor: !!g, id: g?.id ?? null, etkinlik: g?.etkinlik ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
