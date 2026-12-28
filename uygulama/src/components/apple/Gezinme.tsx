"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cikisYap } from "@/app/actions/auth";
import { Ikon, type IkonAd } from "./Ikon";
import { UygulamaSimgesi } from "./Simgeler";

type Oge = { href: string; ad: string; kisaAd?: string; ikon: IkonAd; rozet?: number };

function aktifMi(yol: string, href: string) {
  if (href === "/") return yol === "/";
  return yol === href || yol.startsWith(`${href}/`);
}

function KenarOgesi({ o, aktif }: { o: Oge; aktif: boolean }) {
  return (
    <Link
      href={o.href}
      aria-current={aktif ? "page" : undefined}
      className={`group flex h-8 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] outline-none transition-colors duration-150 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] ${
        aktif ? "bg-fill font-medium text-label" : "text-label hover:bg-fill/60 active:bg-fill"
      }`}
    >
      <Ikon ad={o.ikon} boyut={18} kalinlik={1.7} className={aktif ? "text-blue" : "text-blue/85"} />
      <span className="min-w-0 flex-1 truncate">{o.ad}</span>
      {o.rozet ? (
        <span className="tnum min-w-5 rounded-full bg-fill-2 px-1.5 text-center text-[11px] leading-[18px] font-semibold text-label-secondary">
          {o.rozet}
        </span>
      ) : null}
    </Link>
  );
}

function BolumAdi({ children }: { children: string }) {
  return <p className="mt-5 mb-1 px-2.5 text-[11px] font-semibold text-label-tertiary">{children}</p>;
}

/** macOS kenar çubuğu (yalnızca geniş ekranda). */
export function KenarCubugu({
  ad,
  kullaniciAdi,
  bekleyen,
  acikIs = 0,
}: {
  ad: string;
  kullaniciAdi: string;
  bekleyen: number;
  acikIs?: number;
}) {
  const yol = usePathname();
  const genel: Oge[] = [
    { href: "/", ad: "Genel Bakış", ikon: "ev" },
    { href: "/fikirler", ad: "Fikirler", ikon: "ampul" },
  ];
  const zeka: Oge[] = [
    { href: "/pazar", ad: "Pazar Araştırması", ikon: "grafik" },
    { href: "/oneriler", ad: "Öneriler", ikon: "gelenKutusu", rozet: bekleyen },
    { href: "/isler", ad: "İş Sırası", ikon: "liste", rozet: acikIs },
    { href: "/agentlar", ad: "Agent'lar", ikon: "islemci" },
  ];

  return (
    <aside
      className="masaustu-kabuk fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col hairline-r backdrop-blur-2xl backdrop-saturate-150 lg:flex"
      style={{ backgroundColor: "var(--c-sidebar)" }}
    >
      <div className="masaustu-logo flex items-center gap-2.5 px-5 pt-5 pb-3">
        <UygulamaSimgesi boyut={28} />
        <span className="text-[15px] font-semibold tracking-[-0.01em]">Fikir Atölyesi</span>
      </div>

      <Form action="/fikirler" role="search" className="px-3 pb-1">
        <label className="flex h-8 items-center gap-1.5 rounded-[8px] bg-fill px-2 text-label-secondary focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]">
          <Ikon ad="ara" boyut={15} kalinlik={2} />
          <span className="sr-only">Fikirlerde ara</span>
          <input
            name="q"
            placeholder="Ara"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-label outline-none placeholder:text-label-secondary"
          />
        </label>
      </Form>

      <nav aria-label="Ana menü" className="flex-1 overflow-y-auto px-3 pb-3">
        <BolumAdi>Genel</BolumAdi>
        <div className="flex flex-col gap-px">
          {genel.map((o) => (
            <KenarOgesi key={o.href} o={o} aktif={aktifMi(yol, o.href)} />
          ))}
        </div>
        <BolumAdi>Zekâ</BolumAdi>
        <div className="flex flex-col gap-px">
          {zeka.map((o) => (
            <KenarOgesi key={o.href} o={o} aktif={aktifMi(yol, o.href)} />
          ))}
        </div>
      </nav>

      <div className="flex flex-col gap-px px-3 pt-2 pb-3 hairline-t">
        <KenarOgesi o={{ href: "/ayarlar", ad: "Ayarlar", ikon: "ayarlar" }} aktif={aktifMi(yol, "/ayarlar")} />
        <div className="mt-1 flex items-center gap-2.5 px-2.5 py-1.5">
          <span
            className="grid size-7 flex-none place-items-center rounded-full text-[12px] font-semibold text-white"
            style={{ backgroundImage: "linear-gradient(180deg,#A1A1A6,#6E6E73)" }}
            aria-hidden="true"
          >
            {ad.slice(0, 1).toLocaleUpperCase("tr")}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-medium">{ad}</p>
            <p className="truncate text-[12px] text-label-secondary">@{kullaniciAdi}</p>
          </div>
          <form action={cikisYap}>
            <button
              type="submit"
              title="Çıkış yap"
              aria-label="Çıkış yap"
              className="grid size-7 cursor-pointer place-items-center rounded-full text-label-secondary outline-none transition-colors hover:bg-fill hover:text-label active:opacity-60 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
            >
              <Ikon ad="cikis" boyut={16} kalinlik={1.8} />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

/**
 * iOS sekme çubuğu (dar ekranlarda). Apple düzeninde en fazla 5 sekme.
 * Öneriler'e Genel Bakış widget'ından ve Ayarlar'dan, Agent'lar'a Ayarlar'dan erişilir;
 * bu sayfalardayken ilgili sekme seçili görünür. Bekleyen öneri sayısı Genel Bakış rozetinde.
 */
export function SekmeCubugu({ bekleyen, acikIs = 0 }: { bekleyen: number; acikIs?: number }) {
  const yol = usePathname();
  const sekmeler: Oge[] = [
    { href: "/", ad: "Genel Bakış", kisaAd: "Özet", ikon: "ev", rozet: bekleyen },
    { href: "/fikirler", ad: "Fikirler", ikon: "ampul" },
    { href: "/pazar", ad: "Pazar", ikon: "grafik" },
    { href: "/isler", ad: "İş Sırası", kisaAd: "İşler", ikon: "liste", rozet: acikIs },
    { href: "/ayarlar", ad: "Ayarlar", ikon: "ayarlar" },
  ];
  return (
    <nav
      aria-label="Sekmeler"
      className="masaustu-kabuk fixed inset-x-0 bottom-0 z-40 hairline-t backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
      style={{ backgroundColor: "var(--c-tabbar)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid h-[52px] max-w-xl grid-cols-5">
        {sekmeler.map((o) => {
          const aktif =
            aktifMi(yol, o.href) ||
            (o.href === "/" && aktifMi(yol, "/oneriler")) ||
            (o.href === "/ayarlar" && aktifMi(yol, "/agentlar"));
          return (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={aktif ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 outline-none transition-opacity active:opacity-60 ${
                  aktif ? "text-blue" : "text-gray"
                }`}
              >
                <span className="relative">
                  <Ikon ad={o.ikon} boyut={24} kalinlik={aktif ? 1.9 : 1.6} />
                  {o.rozet ? (
                    <span className="tnum absolute -top-1 -right-2.5 min-w-[17px] rounded-full bg-red px-1 text-center text-[11px] leading-[17px] font-semibold text-white">
                      {o.rozet > 99 ? "99+" : o.rozet}
                    </span>
                  ) : null}
                </span>
                <span className="text-[10px] font-medium tracking-[0.01em]">{o.kisaAd ?? o.ad}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
