import fs from "node:fs";
import { Readable } from "node:stream";
import { aktifKullanici } from "@/lib/auth";
import { fikirGetir } from "@/lib/fikirler";
import { ciktiBilgisi, ciktiYolu, klasorCoz } from "@/lib/ciktilar";

/**
 * Fikre bağlı klasördeki bir çıktıyı (fotoğraf, video, önizleme) panele verir.
 * Yalnızca giriş yapmış kullanıcının kendi fikrinin klasörü; klasör dışına çıkılamaz.
 * Videoların ileri-geri sarılabilmesi için Range isteklerini destekler.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const k = await aktifKullanici();
  if (!k) return new Response("Giriş gerekli.", { status: 401 });
  const f = fikirGetir(k.id, Number((await params).id));
  if (!f) return new Response("Bulunamadı.", { status: 404 });
  const klasor = klasorCoz(f.klasor_yolu);
  if (!klasor) return new Response("Klasör bulunamadı.", { status: 404 });
  const goreli = new URL(req.url).searchParams.get("yol") ?? "";
  const dosya = ciktiYolu(klasor, goreli);
  const bilgi = dosya ? ciktiBilgisi(dosya) : null;
  if (!dosya || !bilgi) return new Response("Dosya bulunamadı.", { status: 404 });

  const boyut = fs.statSync(dosya).size;
  const basliklar: Record<string, string> = {
    "Content-Type": bilgi.mime,
    "Cache-Control": "private, no-cache",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  };
  // Önizleme sayfaları ve SVG kendi kodunu çalıştırabilir: panelden ayrı, kimliksiz bir
  // köken gibi çalışsınlar (çerezlere ve panelin verisine erişemezler).
  if (bilgi.tur === "onizleme" || bilgi.mime === "image/svg+xml")
    basliklar["Content-Security-Policy"] = "sandbox allow-scripts allow-pointer-lock";

  const aralik = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (aralik && boyut > 0) {
    let bas = aralik[1] ? Number(aralik[1]) : NaN;
    let son = aralik[2] ? Number(aralik[2]) : boyut - 1;
    if (Number.isNaN(bas)) {
      bas = Math.max(0, boyut - son);
      son = boyut - 1;
    }
    son = Math.min(son, boyut - 1);
    if (bas > son || bas >= boyut)
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${boyut}` } });
    const akis = fs.createReadStream(dosya, { start: bas, end: son });
    return new Response(Readable.toWeb(akis) as ReadableStream, {
      status: 206,
      headers: { ...basliklar, "Content-Range": `bytes ${bas}-${son}/${boyut}`, "Content-Length": String(son - bas + 1) },
    });
  }

  const akis = fs.createReadStream(dosya);
  return new Response(Readable.toWeb(akis) as ReadableStream, {
    headers: { ...basliklar, "Content-Length": String(boyut) },
  });
}
