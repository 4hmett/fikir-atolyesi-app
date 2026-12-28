import Link from "next/link";
import { notFound } from "next/navigation";
import { girisGerekli } from "@/lib/auth";
import { arastirmaGetir, calisanVarMi, fikirArastirmalari, fikirdeAcikIs, type Ozellik } from "@/lib/zeka";
import { arastirmaBaslat } from "@/app/actions/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, Not, BosDurum } from "@/components/apple/Yuzeyler";
import { Halka, Rozet, SeviyeCubuklari, Cark, riskRengi, seviyeRengi } from "@/components/apple/Gostergeler";
import { SiraDugmesi } from "@/components/SiraDugmesi";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { Ikon } from "@/components/apple/Ikon";
import { murekkepVar, type RenkAd } from "@/components/apple/renk";
import { sure, uzunTarih } from "@/components/apple/zaman";
import { ArastirmaDurumRozeti, TETIKLEYEN } from "@/components/ArastirmaOgeleri";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const k = await girisGerekli();
  const a = arastirmaGetir(k.id, Number((await params).id));
  return { title: a ? `${a.fikir_baslik} · Pazar Raporu` : "Pazar Raporu" };
}

function alanAdi(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function DisBaglanti({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-blue outline-none hover:underline focus-visible:underline ${className}`}
    >
      {children}
      <Ikon ad="disBaglanti" boyut={12} kalinlik={2} />
    </a>
  );
}

function Bolum({
  baslik,
  alt,
  sayi,
  children,
}: {
  baslik: string;
  alt?: string;
  sayi?: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-baseline gap-2">
        <h2 className="text-[22px] font-semibold tracking-[-0.017em]">{baslik}</h2>
        {sayi != null && <span className="tnum text-[15px] text-label-tertiary">{sayi}</span>}
      </div>
      {alt && <p className="-mt-2 mb-3 text-[13px] text-label-secondary">{alt}</p>}
      {children}
    </section>
  );
}

const ONCELIK: Record<Ozellik["oncelik"], { ad: string; renk: RenkAd; alt: string }> = {
  sart: { ad: "Olmazsa olmaz", renk: "red", alt: "Rakiplerin çoğunda var; sende de kesin olmalı." },
  onemli: { ad: "Önemli", renk: "orange", alt: "Fark yaratır; ilk sürümlerde düşünülmeli." },
  iyi: { ad: "Olsa iyi olur", renk: "blue", alt: "Sonraki aşamalar için." },
};

function riskEtiketi(p: number | null) {
  if (p == null) return "Puan yok";
  if (p < 34) return "Düşük risk";
  if (p < 67) return "Orta risk";
  return "Yüksek risk";
}

export default async function RaporSayfasi({ params }: Props) {
  const k = await girisGerekli();
  const a = arastirmaGetir(k.id, Number((await params).id));
  if (!a) notFound();
  const acikIs = fikirdeAcikIs(k.id, a.fikir_id, "arastirma");
  const calisiyor = calisanVarMi(k.id);
  const suruyor = a.durum === "calisiyor" || a.durum === "bekliyor";
  // "Yeniden araştır" yalnızca bu fikrin bir araştırması sürerken pasifleşir.
  const fikirdeSuren = fikirArastirmalari(k.id, a.fikir_id).some(
    (x) => x.durum === "calisiyor" || x.durum === "bekliyor",
  );
  const gecenSure = sure(a.baslangic, a.bitis);
  const riskler = [...a.riskler].sort((x, y) => y.seviye - x.seviye);

  return (
    <Sayfa
      baslik={a.fikir_baslik}
      geri={{ href: "/pazar", etiket: "Pazar" }}
      ustBilgi={
        <>
          <span className="text-[13px] font-semibold tracking-[0.02em] text-label-secondary uppercase">
            Pazar raporu
          </span>
          <ArastirmaDurumRozeti durum={a.durum} />
        </>
      }
      altBaslik={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{uzunTarih(a.baslangic)}</span>
          <span aria-hidden="true">·</span>
          <span>{TETIKLEYEN[a.tetikleyen] ?? a.tetikleyen}</span>
          {gecenSure && (
            <>
              <span aria-hidden="true">·</span>
              <span>{gecenSure} sürdü</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <Link href={`/fikirler/${a.fikir_id}`} className="text-blue hover:underline">
            Fikre git
          </Link>
        </span>
      }
      eylemler={
        <>
          <CalismaIzleyici aktif={calisiyor} />
          <SiraDugmesi
            eylem={arastirmaBaslat}
            alanlar={{ fikir_id: a.fikir_id }}
            acikIs={acikIs}
            disabled={fikirdeSuren}
            tur="gri"
            boyut="kucuk"
            ikon="yenile"
            etiket="Yeniden araştır"
          >
            <span className="hidden sm:inline">Yeniden araştır</span>
          </SiraDugmesi>
        </>
      }
    >
      {suruyor ? (
        <Kart>
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="text-label-secondary">
              <Cark boyut={32} />
            </span>
            <p className="mt-4 text-[20px] font-semibold">Araştırma sürüyor</p>
            <p className="mt-1.5 max-w-md text-[15px] text-label-secondary">
              Agent fikrini yorumluyor, araştıracağı pazar yerlerine karar veriyor ve rakiplerin fiyatlarını topluyor.
              Bitince rapor burada belirir.
            </p>
          </div>
        </Kart>
      ) : a.durum === "hata" ? (
        <Not ikon="uyari" renk="red" baslik="Araştırma tamamlanamadı">
          {a.hata ?? "Bilinmeyen bir hata oluştu."}
        </Not>
      ) : (
        <div className="flex flex-col gap-10">
          {/* Özet + risk puanı */}
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
            <section className="rounded-[20px] bg-surface p-5 shadow-widget sm:p-6">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-blue">
                <Ikon ad="belge" boyut={15} kalinlik={2} /> Özet
              </h2>
              <div className="mt-2 flex max-w-[75ch] flex-col gap-3 text-[16px] leading-[1.6] tracking-[-0.005em]">
                {(a.ozet ?? "Bu araştırma için özet üretilmedi.").split(/\n{2,}/).map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 pt-4 hairline-t sm:grid-cols-4">
                {[
                  ["Pazar yeri", a.pazar_yerleri.length],
                  ["Rakip", a.rakipler.length],
                  ["Risk", a.riskler.length],
                  ["Özellik", a.ozellikler.length],
                ].map(([ad, n]) => (
                  <div key={ad as string}>
                    <dt className="text-[12px] text-label-secondary">{ad}</dt>
                    <dd className="tnum text-[22px] leading-tight font-bold tracking-[-0.02em]">{n}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="flex flex-col items-center justify-center rounded-[20px] bg-surface p-5 text-center shadow-widget">
              <h2 className="sr-only">Risk puanı</h2>
              <Halka
                deger={a.risk_puani ?? 0}
                renk={riskRengi(a.risk_puani)}
                boyut={140}
                kalinlik={15}
                etiket={`Risk puanı ${a.risk_puani ?? "yok"} / 100`}
              >
                <span className="flex flex-col items-center leading-none">
                  <span className="tnum text-[38px] font-bold tracking-[-0.03em]">{a.risk_puani ?? "–"}</span>
                  <span className="mt-1 text-[12px] text-label-secondary">/ 100</span>
                </span>
              </Halka>
              <p className="mt-3 text-[15px] font-semibold" style={{ color: murekkepVar(riskRengi(a.risk_puani)) }}>
                {riskEtiketi(a.risk_puani)}
              </p>
              <p className="text-[12px] text-label-secondary">Genel risk puanı</p>
            </section>
          </div>

          {/* Pazar yerleri */}
          <Bolum
            baslik="Pazar yerleri"
            sayi={a.pazar_yerleri.length}
            alt="Agent'ın bu fikir için araştırmaya karar verdiği yerler ve nedenleri."
          >
            {a.pazar_yerleri.length ? (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {a.pazar_yerleri.map((p, i) => (
                  <li key={`${p.ad}-${i}`} className="flex flex-col rounded-[12px] bg-surface p-4 shadow-kart">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 flex-none place-items-center rounded-[9px] bg-teal/14 text-teal">
                        <Ikon ad="magaza" boyut={19} kalinlik={1.7} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold">{p.ad}</p>
                        <p className="text-[12px] text-label-secondary">{p.tur}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-[13px] leading-relaxed text-label-secondary">
                      <span className="font-medium text-label">Neden seçildi: </span>
                      {p.neden}
                    </p>
                    {p.url && (
                      <DisBaglanti href={p.url} className="mt-auto pt-3 text-[13px]">
                        {alanAdi(p.url)}
                      </DisBaglanti>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Kart>
                <BosDurum kucuk ikon="magaza" baslik="Pazar yeri bulunmadı" />
              </Kart>
            )}
          </Bolum>

          {/* Rakipler ve fiyatlar */}
          <Bolum baslik="Rakipler ve fiyatlar" sayi={a.rakipler.length}>
            {a.rakipler.length ? (
              <Kart className="overflow-hidden">
                <table className="hidden w-full table-fixed text-left text-[13px] md:table">
                  <colgroup>
                    <col className="w-[24%]" />
                    <col className="w-[20%]" />
                    <col />
                    <col />
                  </colgroup>
                  <thead>
                    <tr className="bg-fill/50 text-[12px] tracking-[0.02em] text-label-secondary uppercase">
                      <th className="px-4 py-2.5 font-medium">Rakip</th>
                      <th className="px-4 py-2.5 font-medium">Fiyat</th>
                      <th className="px-4 py-2.5 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-1.5 rounded-full bg-green" aria-hidden="true" />
                          Güçlü yanı
                        </span>
                      </th>
                      <th className="px-4 py-2.5 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-1.5 rounded-full bg-red" aria-hidden="true" />
                          Zayıf yanı
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.rakipler.map((r, i) => (
                      <tr key={`${r.ad}-${i}`} className="align-top transition-colors hairline-t hover:bg-fill/30">
                        <td className="px-4 py-3">
                          <p className="text-[15px] font-medium">{r.ad}</p>
                          {r.url && (
                            <DisBaglanti href={r.url} className="text-[12px]">
                              {alanAdi(r.url)}
                            </DisBaglanti>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="tnum text-[15px] leading-snug font-semibold">{r.fiyat}</p>
                          {r.fiyatModeli && <p className="text-label-secondary">{r.fiyatModeli}</p>}
                        </td>
                        <td className="px-4 py-3 leading-snug text-label-secondary">{r.guclu ?? "—"}</td>
                        <td className="px-4 py-3 leading-snug text-label-secondary">{r.zayif ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="md:hidden">
                  {a.rakipler.map((r, i) => (
                    <li key={`${r.ad}-${i}`} className={`px-4 py-3 ${i ? "hairline-t" : ""}`}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 truncate text-[15px] font-medium">{r.ad}</p>
                        <p className="tnum flex-none text-[15px] font-semibold">{r.fiyat}</p>
                      </div>
                      {r.fiyatModeli && <p className="text-[13px] text-label-secondary">{r.fiyatModeli}</p>}
                      {(r.guclu || r.zayif) && (
                        <dl className="mt-1.5 flex flex-col gap-0.5 text-[13px] text-label-secondary">
                          {r.guclu && (
                            <div>
                              <dt className="inline font-medium text-ink-green">Güçlü: </dt>
                              <dd className="inline">{r.guclu}</dd>
                            </div>
                          )}
                          {r.zayif && (
                            <div>
                              <dt className="inline font-medium text-ink-red">Zayıf: </dt>
                              <dd className="inline">{r.zayif}</dd>
                            </div>
                          )}
                        </dl>
                      )}
                      {r.url && (
                        <DisBaglanti href={r.url} className="mt-1 text-[12px]">
                          {alanAdi(r.url)}
                        </DisBaglanti>
                      )}
                    </li>
                  ))}
                </ul>
              </Kart>
            ) : (
              <Kart>
                <BosDurum kucuk ikon="kisiler" baslik="Rakip bulunmadı" />
              </Kart>
            )}
          </Bolum>

          {/* Riskler */}
          <Bolum baslik="Riskler" sayi={a.riskler.length}>
            {riskler.length ? (
              <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                {riskler.map((r, i) => (
                  <li key={`${r.baslik}-${i}`} className="flex gap-4 pl-4">
                    <span className="flex w-10 flex-none flex-col items-center gap-1 pt-3.5">
                      <SeviyeCubuklari seviye={r.seviye} renk={seviyeRengi(r.seviye)} />
                      <span className="tnum text-[11px] text-label-tertiary">{r.seviye}/5</span>
                    </span>
                    <div className={`min-w-0 flex-1 py-3 pr-4 ${i ? "hairline-t" : ""}`}>
                      <p className="text-[15px] font-medium">{r.baslik}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-label-secondary">{r.aciklama}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Kart>
                <BosDurum kucuk ikon="kalkan" baslik="Risk belirtilmedi" />
              </Kart>
            )}
          </Bolum>

          {/* Özellikler */}
          <Bolum
            baslik="Olması gereken özellikler"
            sayi={a.ozellikler.length}
            alt="Rakiplerin sistemlerinde olan ve sende de bulunması gereken özellikler."
          >
            {a.ozellikler.length ? (
              <div className="flex flex-col gap-6">
                {(Object.keys(ONCELIK) as Ozellik["oncelik"][]).map((o) => {
                  const ogeler = a.ozellikler.filter((x) => x.oncelik === o);
                  if (!ogeler.length) return null;
                  const tanim = ONCELIK[o];
                  return (
                    <div key={o}>
                      <div className="mb-1.5 flex items-center gap-2 px-4">
                        <Rozet renk={tanim.renk} nokta>
                          {tanim.ad}
                        </Rozet>
                        <span className="text-[12px] text-label-secondary">{tanim.alt}</span>
                      </div>
                      <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                        {ogeler.map((x, i) => (
                          <li key={`${x.ad}-${i}`} className="flex gap-3 pl-4">
                            <span className="pt-3.5" style={{ color: murekkepVar(tanim.renk) }}>
                              <Ikon ad={o === "sart" ? "yildiz" : "onay"} boyut={17} kalinlik={1.9} />
                            </span>
                            <div className={`min-w-0 flex-1 py-3 pr-4 ${i ? "hairline-t" : ""}`}>
                              <p className="text-[15px] font-medium">{x.ad}</p>
                              <p className="mt-0.5 text-[13px] leading-relaxed text-label-secondary">{x.neden}</p>
                              {x.rakipler.length > 0 && (
                                <div className="mt-2 flex flex-wrap items-center gap-1">
                                  <span className="text-[11px] text-label-tertiary">Olan rakipler:</span>
                                  {x.rakipler.map((r) => (
                                    <span
                                      key={r}
                                      className="rounded-full bg-fill px-2 py-0.5 text-[11px] text-label-secondary"
                                    >
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Kart>
                <BosDurum kucuk ikon="yildiz" baslik="Özellik listesi yok" />
              </Kart>
            )}
          </Bolum>

          {/* Kaynaklar */}
          {a.kaynaklar.length > 0 && (
            <Bolum baslik="Kaynaklar" sayi={a.kaynaklar.length}>
              <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                {a.kaynaklar.map((s, i) => (
                  <li key={`${s.url}-${i}`}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 pl-4 outline-none transition-colors hover:bg-fill/50 focus-visible:bg-fill active:bg-fill-2"
                    >
                      <span className="text-label-secondary">
                        <Ikon ad="dunya" boyut={18} kalinlik={1.6} />
                      </span>
                      <span
                        className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 pr-4 ${i ? "hairline-t" : ""}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px]">{s.baslik}</span>
                          <span className="block truncate text-[12px] text-label-secondary">{alanAdi(s.url)}</span>
                        </span>
                        <span className="text-label-tertiary">
                          <Ikon ad="disBaglanti" boyut={14} kalinlik={1.9} />
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </Bolum>
          )}
        </div>
      )}
    </Sayfa>
  );
}
