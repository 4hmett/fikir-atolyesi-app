import fs from "node:fs";
import Link from "next/link";
import { boyutEtiketi, ciktilariListele, ciktiYolu, klasorCoz, type Cikti, type CiktiTuru } from "@/lib/ciktilar";
import { goreceZaman } from "@/lib/zaman";
import { klasoruAc } from "@/app/actions/ciktilar";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, BosDurum, Not, BolumBasligi } from "@/components/apple/Yuzeyler";
import { Dugme, DugmeBaglanti } from "@/components/apple/Dugme";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { Ikon, type IkonAd } from "@/components/apple/Ikon";
import { BasitMarkdown } from "@/components/BasitMarkdown";
import { FikirSekmeleri, FikirUstBilgi, fikirBasligi, fikirYukle } from "../ortak";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tur?: string; ac?: string }>;
};

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params, "Çıktılar");
}

const TURLER: { tur: CiktiTuru; baslik: string; tekil: string; ikon: IkonAd }[] = [
  { tur: "video", baslik: "Videolar", tekil: "Video", ikon: "oynat" },
  { tur: "resim", baslik: "Fotoğraflar", tekil: "Fotoğraf", ikon: "izgara" },
  { tur: "onizleme", baslik: "Önizlemeler", tekil: "Önizleme", ikon: "pencere" },
  { tur: "belge", baslik: "Metinler", tekil: "Metin", ikon: "belge" },
];

const zaman = (ms: number) => goreceZaman(new Date(ms).toISOString());
const dosyaUrl = (id: number, yol: string) => `/api/fikirler/${id}/dosya?yol=${encodeURIComponent(yol)}`;

function KlasorDugmesi({ fikirId, yol, etiket = "Klasörde göster" }: { fikirId: number; yol?: string; etiket?: string }) {
  return (
    <form action={klasoruAc}>
      <input type="hidden" name="fikir_id" value={fikirId} />
      {yol && <input type="hidden" name="yol" value={yol} />}
      <Dugme type="submit" tur="gri" boyut="kucuk" ikon="klasor">
        {etiket}
      </Dugme>
    </form>
  );
}

function AltBilgi({ c }: { c: Cikti }) {
  return (
    <div className="min-w-0 px-3 py-2.5">
      <p className="truncate text-[13px] font-medium" title={c.yol}>
        {c.ad}
      </p>
      <p className="tnum truncate text-[12px] text-label-secondary">
        {boyutEtiketi(c.boyut)} · {zaman(c.zaman)}
        {c.yol.includes("/") && <> · {c.yol.slice(0, c.yol.lastIndexOf("/"))}</>}
      </p>
    </div>
  );
}

export default async function FikirCiktilari({ params, searchParams }: Props) {
  const { f } = await fikirYukle(params);
  const { tur: turParam, ac } = await searchParams;
  const kok = `/fikirler/${f.id}/ciktilar`;
  const klasor = klasorCoz(f.klasor_yolu);
  const { dosyalar, kesildi } = klasor ? ciktilariListele(klasor) : { dosyalar: [], kesildi: false };
  const secili = TURLER.find((t) => t.tur === turParam)?.tur ?? null;
  const sayilar = Object.fromEntries(TURLER.map((t) => [t.tur, dosyalar.filter((d) => d.tur === t.tur).length]));

  const ortak = {
    baslik: f.baslik,
    geri: { href: "/fikirler", etiket: "Fikirler" },
    ustBilgi: <FikirUstBilgi f={f} />,
    ust: <FikirSekmeleri id={f.id} aktif="ciktilar" />,
  };

  // ---------------------------------------------------------------- tek dosya görünümü
  const acik = ac ? dosyalar.find((d) => d.yol === ac) : undefined;
  if (acik && klasor) {
    const ayni = dosyalar.filter((d) => d.tur === acik.tur);
    const i = ayni.indexOf(acik);
    const onceki = ayni[i - 1];
    const sonraki = ayni[i + 1];
    const tanim = TURLER.find((t) => t.tur === acik.tur)!;
    const url = dosyaUrl(f.id, acik.yol);
    let metin = "";
    if (acik.tur === "belge") {
      const tam = ciktiYolu(klasor, acik.yol);
      try {
        metin = tam ? fs.readFileSync(tam, "utf8").slice(0, 400_000) : "";
      } catch {
        metin = "";
      }
    }
    return (
      <Sayfa {...ortak} altBaslik={`${tanim.tekil} · ${boyutEtiketi(acik.boyut)} · ${zaman(acik.zaman)}`}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <DugmeBaglanti href={`${kok}?tur=${acik.tur}`} tur="tonlu" boyut="kucuk" ikon="sol">
            {tanim.baslik}
          </DugmeBaglanti>
          <h2 className="min-w-0 flex-1 truncate px-1 text-[17px] font-semibold" title={acik.yol}>
            {acik.yol}
          </h2>
          <div className="flex items-center gap-2">
            {onceki ? (
              <DugmeBaglanti href={`${kok}?ac=${encodeURIComponent(onceki.yol)}`} boyut="kucuk" aria-label="Önceki">
                <Ikon ad="sol" boyut={15} kalinlik={2.2} />
              </DugmeBaglanti>
            ) : null}
            {sonraki ? (
              <DugmeBaglanti href={`${kok}?ac=${encodeURIComponent(sonraki.yol)}`} boyut="kucuk" aria-label="Sonraki">
                <Ikon ad="sag" boyut={15} kalinlik={2.2} />
              </DugmeBaglanti>
            ) : null}
            <KlasorDugmesi fikirId={f.id} yol={acik.yol} />
          </div>
        </div>

        {acik.tur === "resim" && (
          <Kart className="grid place-items-center overflow-hidden bg-black/90 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={acik.ad} className="max-h-[78vh] w-auto max-w-full object-contain" />
          </Kart>
        )}
        {acik.tur === "video" && (
          <Kart className="grid place-items-center overflow-hidden bg-black p-0">
            <video src={url} controls autoPlay playsInline className="max-h-[80vh] w-full bg-black object-contain" />
          </Kart>
        )}
        {acik.tur === "onizleme" && (
          <div className="flex flex-col items-center gap-3">
            {/* Önizleme sayfaları kendi çerçevesini ve düğmelerini çizer: geniş, yüksek bir alan ver. */}
            <div className="h-[calc(100dvh-230px)] min-h-[560px] w-full overflow-hidden rounded-[14px] bg-black shadow-kart">
              <iframe
                src={url}
                title={acik.ad}
                sandbox="allow-scripts allow-pointer-lock"
                allow="autoplay; fullscreen"
                className="size-full border-0"
              />
            </div>
            <a href={url} target="_blank" rel="noreferrer" className="text-[13px] text-blue hover:underline">
              Tam ekranda aç
            </a>
          </div>
        )}
        {acik.tur === "belge" && (
          <Kart className="px-5 py-5 sm:px-7">
            {metin.trim() ? (
              acik.ad.toLowerCase().endsWith(".md") ? (
                <BasitMarkdown metin={metin} />
              ) : (
                <pre className="text-[14px] leading-relaxed whitespace-pre-wrap">{metin}</pre>
              )
            ) : (
              <p className="text-[15px] text-label-secondary">Dosya boş ya da okunamadı.</p>
            )}
          </Kart>
        )}
      </Sayfa>
    );
  }

  // ---------------------------------------------------------------- liste
  const gorunen = TURLER.filter((t) => !secili || t.tur === secili);

  return (
    <Sayfa
      {...ortak}
      altBaslik={klasor ? `${dosyalar.length} dosya · ${f.klasor_yolu}` : "Proje klasöründeki fotoğraf ve videolar"}
      eylemler={klasor ? <KlasorDugmesi fikirId={f.id} etiket="Klasörü aç" /> : null}
    >
      {!f.klasor_yolu ? (
        <Kart>
          <BosDurum
            ikon="klasor"
            baslik="Bu fikre bağlı klasör yok"
            aciklama="Fikir Ayarları’nda bir proje klasörü seçersen, içindeki fotoğraf, video ve önizlemeler burada görünür."
            eylem={
              <DugmeBaglanti href={`/fikirler/${f.id}/ayarlar`} tur="tonlu" ikon="ayarlar">
                Klasör seç
              </DugmeBaglanti>
            }
          />
        </Kart>
      ) : !klasor ? (
        <Not
          ikon="uyari"
          renk="orange"
          baslik="Klasör bulunamadı"
          eylem={
            <DugmeBaglanti href={`/fikirler/${f.id}/ayarlar`} tur="tonlu" boyut="kucuk">
              Düzelt
            </DugmeBaglanti>
          }
        >
          “{f.klasor_yolu}” bu bilgisayarda yok. Fikir Ayarları’nda klasörün tam yolunu yaz (ör.
          C:\Users\…\Masaüstü\Proje).
        </Not>
      ) : dosyalar.length === 0 ? (
        <Kart>
          <BosDurum
            ikon="izgara"
            baslik="Henüz çıktı yok"
            aciklama="Klasöre fotoğraf (png, jpg, webp), video (mp4, webm, mov), önizleme (html) ya da metin (md, txt) eklendiğinde burada görünür."
          />
        </Kart>
      ) : (
        <>
          <SegmentBaglanti
            etiket="Çıktı türü"
            className="mb-6"
            ogeler={[
              { href: kok, etiket: "Tümü", aktif: !secili, sayi: dosyalar.length },
              ...TURLER.filter((t) => sayilar[t.tur] > 0).map((t) => ({
                href: `${kok}?tur=${t.tur}`,
                etiket: t.baslik,
                aktif: secili === t.tur,
                sayi: sayilar[t.tur],
              })),
            ]}
          />
          {kesildi && (
            <Not className="mb-6" ikon="bilgi" renk="blue">
              Klasörde çok fazla dosya var; en yeni 600 tanesi gösteriliyor.
            </Not>
          )}
          <div className="flex flex-col gap-10">
            {gorunen.map((t) => {
              const liste = dosyalar.filter((d) => d.tur === t.tur);
              if (!liste.length) return null;
              return (
                <section key={t.tur} aria-labelledby={`baslik-${t.tur}`}>
                  <BolumBasligi id={`baslik-${t.tur}`} baslik={t.baslik} alt={`${liste.length} dosya · en yeni önce`} />

                  {t.tur === "video" && (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                      {liste.map((c) => (
                        <Kart key={c.yol} as="article" className="overflow-hidden">
                          <video
                            src={`${dosyaUrl(f.id, c.yol)}#t=0.5`}
                            controls
                            preload="metadata"
                            playsInline
                            className="aspect-[9/16] w-full bg-black object-contain"
                          />
                          <Link href={`${kok}?ac=${encodeURIComponent(c.yol)}`} className="block hover:bg-fill/50">
                            <AltBilgi c={c} />
                          </Link>
                        </Kart>
                      ))}
                    </div>
                  )}

                  {t.tur === "resim" && (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                      {liste.map((c) => (
                        <Link
                          key={c.yol}
                          href={`${kok}?ac=${encodeURIComponent(c.yol)}`}
                          title={`${c.yol} · ${boyutEtiketi(c.boyut)}`}
                          className="group relative aspect-square overflow-hidden rounded-[10px] bg-fill outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={dosyaUrl(f.id, c.yol)}
                            alt={c.ad}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                          <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-2 pt-6 pb-1.5 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                            {c.ad}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {(t.tur === "onizleme" || t.tur === "belge") && (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {liste.map((c) => (
                        <Link
                          key={c.yol}
                          href={`${kok}?ac=${encodeURIComponent(c.yol)}`}
                          className="flex items-center gap-3 rounded-[12px] bg-surface pl-3 shadow-kart outline-none transition-transform duration-150 active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
                        >
                          <span
                            className={`grid size-10 flex-none place-items-center rounded-[10px] ${
                              t.tur === "onizleme" ? "bg-purple/12 text-purple" : "bg-blue/12 text-blue"
                            }`}
                          >
                            <Ikon ad={t.ikon} boyut={20} kalinlik={1.8} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <AltBilgi c={c} />
                          </span>
                          <Ikon ad="sag" boyut={14} kalinlik={2.2} className="mr-3 text-label-tertiary" />
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </Sayfa>
  );
}
