import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type IkonAd } from "./Ikon";
import { murekkepVar, renkVar, zeminVar, type RenkAd } from "./renk";

const WIDGET_BOYUT = {
  kucuk: "col-span-1 row-span-1",
  orta: "col-span-2 row-span-1",
  buyuk: "col-span-2 row-span-2",
  /** Izgaranın tüm genişliği (md+ 4 sütun), bir satır yüksekliği. */
  genis: "col-span-2 row-span-1 md:col-span-4",
} as const;

/** macOS widget görünümü: 20px yarıçap, yüzey, çok hafif gölge. */
export function Widget({
  boyut = "kucuk",
  baslik,
  ikon,
  renk = "blue",
  href,
  sag,
  children,
  className = "",
}: {
  boyut?: keyof typeof WIDGET_BOYUT;
  baslik?: string;
  ikon?: IkonAd;
  renk?: RenkAd;
  href?: string;
  sag?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ic = (
    <>
      {(baslik || ikon) && (
        <div className="mb-2 flex items-center gap-1.5">
          {ikon && (
            <span style={{ color: renkVar(renk) }}>
              <Ikon ad={ikon} boyut={15} kalinlik={2} />
            </span>
          )}
          {baslik && (
            <span className="truncate text-[13px] font-semibold" style={{ color: murekkepVar(renk) }}>
              {baslik}
            </span>
          )}
          <span className="ml-auto flex items-center">{sag}</span>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </>
  );
  const sinif = `${WIDGET_BOYUT[boyut]} flex min-w-0 flex-col overflow-hidden rounded-[20px] bg-surface p-4 shadow-widget ${className}`;
  if (href) {
    return (
      <Link
        href={href}
        className={`${sinif} outline-none transition-transform duration-150 ease-out active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]`}
      >
        {ic}
      </Link>
    );
  }
  return <section className={sinif}>{ic}</section>;
}

/** Sade yüzey kartı (gruplanmış blok ile aynı dil). */
export function Kart({ children, className = "", as = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  const E = as;
  return <E className={`rounded-[12px] bg-surface shadow-kart ${className}`}>{children}</E>;
}

/** Bölüm başlığı (Başlık 2, isteğe bağlı sağ eylem). */
export function BolumBasligi({ baslik, alt, sag, id }: { baslik: string; alt?: ReactNode; sag?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-[22px] font-semibold tracking-[-0.017em]">
          {baslik}
        </h2>
        {alt && <p className="mt-0.5 text-[13px] text-label-secondary">{alt}</p>}
      </div>
      {sag && <div className="flex flex-none items-center gap-2">{sag}</div>}
    </div>
  );
}

/** Boş durum: büyük gri simge, başlık, açıklama, tonlu düğme. */
export function BosDurum({
  ikon,
  baslik,
  aciklama,
  eylem,
  kucuk,
}: {
  ikon: IkonAd;
  baslik: string;
  aciklama?: ReactNode;
  eylem?: ReactNode;
  kucuk?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${kucuk ? "px-6 py-10" : "px-6 py-20"}`}>
      <Ikon ad={ikon} boyut={kucuk ? 40 : 56} kalinlik={1.2} className="text-label-tertiary" />
      <p className={`mt-4 font-semibold tracking-[-0.01em] ${kucuk ? "text-[17px]" : "text-[20px]"}`}>{baslik}</p>
      {aciklama && <p className="mt-1.5 max-w-sm text-[15px] leading-snug text-label-secondary">{aciklama}</p>}
      {eylem && <div className="mt-5 flex flex-wrap justify-center gap-2">{eylem}</div>}
    </div>
  );
}

/** Bilgi / uyarı notu (iOS tarzı sade kutu). */
export function Not({
  ikon = "bilgi",
  renk = "blue",
  baslik,
  children,
  eylem,
  className = "",
}: {
  ikon?: IkonAd;
  renk?: RenkAd;
  baslik?: ReactNode;
  children?: ReactNode;
  eylem?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-[12px] px-4 py-3 ${className}`}
      style={{ backgroundColor: zeminVar(renk, 10) }}
      role="note"
    >
      <span style={{ color: renkVar(renk) }} className="mt-px">
        <Ikon ad={ikon} boyut={18} kalinlik={1.8} />
      </span>
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        {baslik && <p className="font-semibold text-label">{baslik}</p>}
        {children && <div className="text-label-secondary">{children}</div>}
      </div>
      {eylem && <div className="flex-none self-center">{eylem}</div>}
    </div>
  );
}

/** Gri iskelet bloğu. */
export function Iskelet({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-[8px] bg-fill ${className}`} aria-hidden="true" />;
}
