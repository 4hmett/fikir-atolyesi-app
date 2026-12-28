import Form from "next/form";
import Link from "next/link";
import { girisGerekli } from "@/lib/auth";
import { DURUMLAR, durumBul, gecerliDurum } from "@/lib/durumlar";
import { etiketListesi, fikirleriGetir, ilerleme, type Fikir } from "@/lib/fikirler";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { BosDurum } from "@/components/apple/Yuzeyler";
import { Halka, DurumRozeti, Nokta, IlerlemeCubugu } from "@/components/apple/Gostergeler";
import { GrupBasligi } from "@/components/apple/Liste";
import { Ikon } from "@/components/apple/Ikon";
import { durumRengi, murekkepVar, renkVar, zeminVar } from "@/components/apple/renk";

export const metadata = { title: "Fikirler" };

// Gruplu listede önce üzerinde çalışılanlar, en sonda kapananlar
const GRUP_SIRASI = ["aktif", "deger", "fikir", "bekle", "tamam", "iptal"];

type Arama = { durum?: string; q?: string; gorunum?: string };

function adres(p: { durum?: string | null; q?: string; gorunum?: string }) {
  const s = new URLSearchParams();
  if (p.durum) s.set("durum", p.durum);
  if (p.q) s.set("q", p.q);
  if (p.gorunum && p.gorunum !== "liste") s.set("gorunum", p.gorunum);
  const t = s.toString();
  return t ? `/fikirler?${t}` : "/fikirler";
}

function ListeSatiri({ f, ilk }: { f: Fikir; ilk: boolean }) {
  const yuzde = ilerleme(f);
  const renk = durumRengi(f.durum);
  const etiketler = etiketListesi(f.etiketler);
  return (
    <li>
      <Link
        href={`/fikirler/${f.id}`}
        className="group/satir flex items-center gap-3.5 pl-4 outline-none transition-colors duration-150 hover:bg-fill/50 focus-visible:bg-fill active:bg-fill-2"
      >
        <Halka deger={yuzde} renk={renk} boyut={34} kalinlik={4} etiket={`İlerleme %${yuzde}`} />
        <div className={`flex min-w-0 flex-1 items-center gap-4 py-3 pr-4 ${ilk ? "" : "hairline-t"}`}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium">{f.baslik}</p>
            <p className="mt-0.5 truncate text-[13px] text-label-secondary">
              {f.durum === "iptal" && f.iptal_nedeni ? (
                <span className="text-ink-red">İptal nedeni: {f.iptal_nedeni}</span>
              ) : (
                f.aciklama || "Açıklama yok"
              )}
            </p>
            {etiketler.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {etiketler.slice(0, 4).map((e) => (
                  <span key={e} className="rounded-[5px] bg-fill px-1.5 py-px text-[11px] text-label-secondary">
                    {e}
                  </span>
                ))}
              </div>
            )}
          </div>
          {f.adim_toplam > 0 && (
            <div
              className="hidden w-28 flex-none flex-col gap-1.5 lg:flex"
              aria-label={`${f.adim_biten}/${f.adim_toplam} adım`}
            >
              <span className="tnum text-right text-[12px] text-label-secondary">
                {f.adim_biten}/{f.adim_toplam} adım
              </span>
              <IlerlemeCubugu deger={(f.adim_biten / f.adim_toplam) * 100} renk={renk} />
            </div>
          )}
          <div className="hidden w-[132px] flex-none flex-col items-end gap-1 sm:flex">
            <DurumRozeti durum={f.durum} />
            <span className="tnum text-[12px] text-label-tertiary">{goreceZaman(f.guncelleme)}</span>
          </div>
          <span className="sm:hidden">
            <Nokta renk={renk} />
          </span>
          <Ikon ad="sag" boyut={14} kalinlik={2.2} className="text-label-tertiary" />
        </div>
      </Link>
    </li>
  );
}

function GaleriKarti({ f }: { f: Fikir }) {
  const yuzde = ilerleme(f);
  const renk = durumRengi(f.durum);
  const etiketler = etiketListesi(f.etiketler);
  return (
    <li>
      <Link
        href={`/fikirler/${f.id}`}
        className="flex h-full flex-col rounded-[20px] bg-surface p-5 shadow-widget outline-none transition-transform duration-150 ease-out active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
            style={{ color: murekkepVar(renk) }}
          >
            <Nokta renk={renk} boyut={7} />
            {durumBul(f.durum).ad}
          </span>
          <Halka deger={yuzde} renk={renk} boyut={48} kalinlik={5.5}>
            <span className="tnum text-[11px] font-semibold">{yuzde}</span>
          </Halka>
        </div>
        <h3 className="mt-1 line-clamp-2 text-[17px] leading-snug font-semibold tracking-[-0.01em]">{f.baslik}</h3>
        <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-label-secondary">
          {f.durum === "iptal" && f.iptal_nedeni ? `İptal nedeni: ${f.iptal_nedeni}` : f.aciklama || "Açıklama yok"}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="flex min-w-0 flex-wrap gap-1">
            {etiketler.slice(0, 3).map((e) => (
              <span
                key={e}
                className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{ backgroundColor: zeminVar(renk, 12), color: murekkepVar(renk) }}
              >
                {e}
              </span>
            ))}
          </div>
          <span className="tnum flex-none text-[12px] text-label-tertiary">
            {f.adim_toplam ? `${f.adim_biten}/${f.adim_toplam} adım` : goreceZaman(f.guncelleme)}
          </span>
        </div>
      </Link>
    </li>
  );
}

export default async function FikirlerSayfasi({ searchParams }: { searchParams: Promise<Arama> }) {
  const k = await girisGerekli();
  const { durum, q, gorunum: g } = await searchParams;
  const gorunum = g === "galeri" ? "galeri" : "liste";
  const filtre = durum && gecerliDurum(durum) ? durum : null;
  const aramaMetni = (q ?? "").trim();
  const arama = aramaMetni.toLocaleLowerCase("tr");
  const hepsi = fikirleriGetir(k.id);
  const liste = hepsi.filter(
    (f) =>
      (!filtre || f.durum === filtre) &&
      (!arama || `${f.baslik} ${f.aciklama} ${f.etiketler}`.toLocaleLowerCase("tr").includes(arama)),
  );

  const suzgecler = [
    { id: null as string | null, ad: "Tümü" },
    ...DURUMLAR.map((d) => ({ id: d.id as string | null, ad: d.ad })),
  ];

  return (
    <Sayfa
      baslik="Fikirler"
      altBaslik={`${hepsi.length} fikir · ${hepsi.filter((f) => f.durum === "aktif").length} aktif proje`}
      eylemler={
        <DugmeBaglanti href="/fikirler/yeni" tur="dolu" boyut="kucuk" ikon="arti">
          <span className="hidden sm:inline">Yeni Fikir</span>
        </DugmeBaglanti>
      }
    >
      {/* Arama ve görünüm */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Form role="search" className="min-w-0 flex-1" action="/fikirler">
          {filtre && <input type="hidden" name="durum" value={filtre} />}
          {gorunum === "galeri" && <input type="hidden" name="gorunum" value="galeri" />}
          <label className="flex h-9 items-center gap-2 rounded-[10px] bg-fill px-2.5 text-label-secondary focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]">
            <Ikon ad="ara" boyut={16} kalinlik={2} />
            <span className="sr-only">Fikirlerde ara</span>
            <input
              name="q"
              type="search"
              defaultValue={aramaMetni}
              placeholder="Başlık, açıklama ya da etiket"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-label outline-none placeholder:text-label-secondary"
            />
          </label>
        </Form>
        <SegmentBaglanti
          etiket="Görünüm"
          className="self-start sm:self-auto"
          ogeler={[
            {
              href: adres({ durum: filtre, q: aramaMetni, gorunum: "liste" }),
              etiket: "Liste",
              ikon: "liste",
              aktif: gorunum === "liste",
            },
            {
              href: adres({ durum: filtre, q: aramaMetni, gorunum: "galeri" }),
              etiket: "Galeri",
              ikon: "izgara",
              aktif: gorunum === "galeri",
            },
          ]}
        />
      </div>

      {/* Durum süzgeci */}
      <nav
        aria-label="Duruma göre süz"
        className="serit -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {suzgecler.map((d) => {
          const n = d.id ? hepsi.filter((f) => f.durum === d.id).length : hepsi.length;
          const secili = filtre === d.id;
          const renk = d.id ? durumRengi(d.id) : "blue";
          return (
            <Link
              key={d.id ?? "hepsi"}
              href={adres({ durum: d.id, q: aramaMetni, gorunum })}
              aria-current={secili ? "true" : undefined}
              scroll={false}
              className={`flex h-8 flex-none items-center gap-1.5 rounded-full px-3 text-[13px] font-medium outline-none transition-colors duration-150 active:opacity-70 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] ${
                secili ? "text-white" : "bg-surface text-label shadow-kart hover:bg-fill"
              }`}
              style={
                secili
                  ? { backgroundColor: d.id ? renkVar(renk) : "var(--c-label)", color: d.id ? "#fff" : "var(--c-bg)" }
                  : undefined
              }
            >
              {d.id && !secili && <Nokta renk={renk} boyut={7} />}
              {d.ad}
              <span className={`tnum text-[12px] ${secili ? "opacity-75" : "text-label-tertiary"}`}>{n}</span>
            </Link>
          );
        })}
      </nav>

      {liste.length === 0 ? (
        <div className="rounded-[12px] bg-surface shadow-kart">
          <BosDurum
            ikon={hepsi.length ? "ara" : "ampul"}
            baslik={hepsi.length ? "Sonuç yok" : "Henüz fikir yok"}
            aciklama={
              hepsi.length
                ? aramaMetni
                  ? `“${aramaMetni}” için eşleşen fikir bulunamadı.`
                  : "Bu durumda fikir yok. Başka bir süzgeç seç."
                : "İlk fikrini ekleyerek başla. Kontrol agent'ı onu senin için araştırmaya başlar."
            }
            eylem={
              hepsi.length ? (
                <DugmeBaglanti href={adres({ gorunum })} tur="tonlu">
                  Süzgeci temizle
                </DugmeBaglanti>
              ) : (
                <DugmeBaglanti href="/fikirler/yeni" tur="tonlu" ikon="arti">
                  Yeni fikir
                </DugmeBaglanti>
              )
            }
          />
        </div>
      ) : gorunum === "liste" ? (
        !filtre && !arama ? (
          // Hatırlatıcılar gibi: durumlara göre gruplanmış listeler
          <div className="flex flex-col gap-7">
            {GRUP_SIRASI.map((id) => durumBul(id)).map((d) => {
              const grup = liste.filter((f) => f.durum === d.id);
              if (!grup.length) return null;
              return (
                <section key={d.id} aria-label={d.ad}>
                  <GrupBasligi as="h2" className="flex items-center gap-2">
                    <Nokta renk={durumRengi(d.id)} boyut={7} />
                    {d.ad}
                    <span className="tnum text-label-tertiary">{grup.length}</span>
                  </GrupBasligi>
                  <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                    {grup.map((f, i) => (
                      <ListeSatiri key={f.id} f={f} ilk={i === 0} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : (
          <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
            {liste.map((f, i) => (
              <ListeSatiri key={f.id} f={f} ilk={i === 0} />
            ))}
          </ul>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {liste.map((f) => (
            <GaleriKarti key={f.id} f={f} />
          ))}
        </ul>
      )}
    </Sayfa>
  );
}
