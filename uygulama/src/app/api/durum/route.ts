import { aktifKullanici } from "@/lib/auth";
import { acikIsSayisi, bekleyenOneriSayisi, calisanVarMi } from "@/lib/zeka";

/** Ön yüzün periyodik olarak sorduğu durum: bir şey (API) çalışıyor mu, kaç öneri ve kaç açık iş bekliyor. */
export async function GET() {
  const k = await aktifKullanici();
  if (!k) return Response.json({ hata: "Giriş gerekli." }, { status: 401 });
  return Response.json(
    { calisiyor: calisanVarMi(k.id), bekleyenOneri: bekleyenOneriSayisi(k.id), acikIs: acikIsSayisi(k.id) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
