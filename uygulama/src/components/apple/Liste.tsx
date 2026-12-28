import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon } from "./Ikon";

// iOS: 13pt, normal ağırlık, büyük harf, ikincil renk
const GRUP_BASLIGI = "text-[13px] leading-[18px] font-normal uppercase tracking-[0.02em] text-label-secondary";

/**
 * Gruplanmış listenin üstündeki küçük, büyük harfli başlık (iOS Ayarlar).
 * `yalin` verilirse dış boşluk eklenmez (başlığı kendi satırına yerleştiren bileşenler için).
 */
export function GrupBasligi({
  children,
  as: E = "h2",
  yalin,
  id,
  className = "",
}: {
  children: ReactNode;
  as?: "h2" | "h3";
  yalin?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <E id={id} className={`${GRUP_BASLIGI} ${yalin ? "" : "mb-1.5 px-4"} ${className}`}>
      {children}
    </E>
  );
}

/** iOS Ayarlar tarzı gruplanmış liste bloğu. */
export function Grup({
  baslik,
  alt,
  sag,
  children,
  id,
  className = "",
}: {
  baslik?: ReactNode;
  alt?: ReactNode;
  sag?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-20 ${className}`}>
      {(baslik || sag) && (
        <div className="mb-1.5 flex items-end justify-between gap-3 px-4">
          {baslik && <GrupBasligi yalin>{baslik}</GrupBasligi>}
          {sag}
        </div>
      )}
      <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">{children}</div>
      {alt && <div className="mt-1.5 px-4 text-[13px] leading-snug text-label-secondary">{alt}</div>}
    </section>
  );
}

/**
 * Gruplanmış listede tek satır. Solda isteğe bağlı simge; sağda değer, özel içerik ya da ›.
 * Satırlar arası ayırıcı soldan girintilidir (ilk satırda yoktur).
 */
export function Satir({
  sol,
  baslik,
  alt,
  deger,
  children,
  href,
  tehlike,
  ok,
  yukseklik = "normal",
  className = "",
}: {
  sol?: ReactNode;
  baslik?: ReactNode;
  alt?: ReactNode;
  deger?: ReactNode;
  children?: ReactNode;
  href?: string;
  tehlike?: boolean;
  ok?: boolean;
  yukseklik?: "normal" | "buyuk";
  className?: string;
}) {
  const ic = (
    <>
      {sol && <span className="flex flex-none items-center py-2">{sol}</span>}
      <span
        className={`flex min-w-0 flex-1 items-center gap-3 pr-4 hairline-t group-first/satir:border-t-0 ${
          yukseklik === "buyuk" ? "min-h-[60px] py-2.5" : "min-h-11 py-2"
        }`}
      >
        {(baslik || alt) && (
          <span className="flex min-w-0 flex-1 flex-col">
            {baslik && (
              <span className={`truncate text-[15px] ${tehlike ? "text-ink-red" : "text-label"}`}>{baslik}</span>
            )}
            {alt && <span className="line-clamp-2 text-[13px] leading-snug text-label-secondary">{alt}</span>}
          </span>
        )}
        {children}
        {deger != null && (
          <span className="tnum flex-none truncate text-[15px] text-label-secondary">{deger}</span>
        )}
        {(href || ok) && <Ikon ad="sag" boyut={14} kalinlik={2.2} className="text-label-tertiary" />}
      </span>
    </>
  );
  const sinif = `group/satir flex items-stretch gap-3 pl-4 ${className}`;
  if (href) {
    return (
      <Link
        href={href}
        className={`${sinif} outline-none transition-colors duration-150 hover:bg-fill/50 focus-visible:bg-fill active:bg-fill-2`}
      >
        {ic}
      </Link>
    );
  }
  return <div className={sinif}>{ic}</div>;
}
