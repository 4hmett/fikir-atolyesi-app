import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { Ikon, type IkonAd } from "./Ikon";

export type DugmeTuru = "dolu" | "tonlu" | "gri" | "duz" | "tehlike";
export type DugmeBoyutu = "kucuk" | "orta" | "buyuk";

const TEMEL =
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium cursor-pointer " +
  "transition-[opacity,transform,background-color,filter] duration-150 ease-out active:scale-[0.98] active:opacity-70 " +
  "outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] " +
  "disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40";

const TUR: Record<DugmeTuru, string> = {
  dolu: "bg-blue text-white shadow-[0_0.5px_1px_rgba(0,0,0,.12),inset_0_0.5px_0_rgba(255,255,255,.12)] hover:brightness-[1.06]",
  tonlu: "bg-blue/15 text-ink-blue hover:bg-blue/20",
  gri: "bg-fill text-label hover:bg-fill-2",
  duz: "bg-transparent text-blue hover:opacity-80",
  tehlike: "bg-red/12 text-ink-red hover:bg-red/18",
};

const BOYUT: Record<DugmeBoyutu, string> = {
  kucuk: "h-7 rounded-[7px] px-2.5 text-[13px]",
  orta: "h-[34px] rounded-[8px] px-3.5 text-[14px]",
  buyuk: "h-[50px] rounded-[12px] px-5 text-[17px] font-semibold",
};

const DUZ_BOYUT: Record<DugmeBoyutu, string> = {
  kucuk: "h-7 px-1 text-[13px]",
  orta: "h-[34px] px-1.5 text-[15px]",
  buyuk: "h-[50px] px-2 text-[17px] font-semibold",
};

export function dugmeSinifi(tur: DugmeTuru = "gri", boyut: DugmeBoyutu = "orta", ek = "") {
  return `${TEMEL} ${TUR[tur]} ${tur === "duz" ? DUZ_BOYUT[boyut] : BOYUT[boyut]} ${ek}`;
}

type Ortak = { tur?: DugmeTuru; boyut?: DugmeBoyutu; ikon?: IkonAd; genis?: boolean; children?: ReactNode };

export function Dugme({
  tur = "gri",
  boyut = "orta",
  ikon,
  genis,
  className = "",
  children,
  type = "button",
  ...p
}: Ortak & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={dugmeSinifi(tur, boyut, `${genis ? "w-full" : ""} ${className}`)} {...p}>
      {ikon && <Ikon ad={ikon} boyut={boyut === "kucuk" ? 15 : 17} kalinlik={1.9} />}
      {children}
    </button>
  );
}

export function DugmeBaglanti({
  tur = "gri",
  boyut = "orta",
  ikon,
  genis,
  className = "",
  children,
  ...p
}: Ortak & ComponentProps<typeof Link>) {
  return (
    <Link className={dugmeSinifi(tur, boyut, `${genis ? "w-full" : ""} ${className}`)} {...p}>
      {ikon && <Ikon ad={ikon} boyut={boyut === "kucuk" ? 15 : 17} kalinlik={1.9} />}
      {children}
    </Link>
  );
}

/** Araç çubuğu için yuvarlak simge düğmesi. */
export function IkonDugme({
  ikon,
  etiket,
  className = "",
  type = "button",
  ...p
}: { ikon: IkonAd; etiket: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-label={etiket}
      title={etiket}
      className={`${TEMEL} size-8 rounded-full text-blue hover:bg-fill ${className}`}
      {...p}
    >
      <Ikon ad={ikon} boyut={19} kalinlik={1.8} />
    </button>
  );
}

export function IkonBaglanti({
  ikon,
  etiket,
  className = "",
  ...p
}: { ikon: IkonAd; etiket: string } & ComponentProps<typeof Link>) {
  return (
    <Link aria-label={etiket} title={etiket} className={`${TEMEL} size-8 rounded-full text-blue hover:bg-fill ${className}`} {...p}>
      <Ikon ad={ikon} boyut={19} kalinlik={1.8} />
    </Link>
  );
}
