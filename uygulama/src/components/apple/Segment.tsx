import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type IkonAd } from "./Ikon";

const KAP = "inline-flex rounded-[9px] bg-fill p-[2px]";
// flex-auto + min-w-max: parçalar içerik genişliğinden başlar, kalan yeri paylaşır ve metin hiçbir zaman kesilmez
// (dar ekranda "Geçmiş", "Ayarlar" tam görünür). Dar ekranda yatay iç boşluk biraz azalır.
const PARCA =
  "relative flex h-7 min-w-max flex-auto items-center justify-center gap-1.5 rounded-[7px] px-2.5 text-[13px] font-medium sm:px-3.5 " +
  "whitespace-nowrap transition-[background-color,box-shadow,color] duration-150 outline-none " +
  "focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]";
const SECILI = "bg-segment text-label shadow-segment";
const NORMAL = "text-label hover:bg-fill/60 active:opacity-70";

export type SegmentOge = { href: string; etiket: string; aktif: boolean; ikon?: IkonAd; sayi?: number };

/** Segment kontrol biçiminde gerçek bağlantılar (sayfa sekmeleri, görünüm seçimi). */
export function SegmentBaglanti({
  ogeler,
  etiket,
  genis,
  className = "",
}: {
  ogeler: SegmentOge[];
  etiket: string;
  genis?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label={etiket} className={`${KAP} ${genis ? "flex w-full" : ""} ${className}`}>
      {ogeler.map((o, i) => {
        const onceki = ogeler[i - 1];
        // Seçili olmayan iki parça arasında ince ayırıcı (macOS)
        const ayirici = i > 0 && !o.aktif && onceki && !onceki.aktif;
        return (
          <Link
            key={o.href}
            href={o.href}
            aria-current={o.aktif ? "page" : undefined}
            className={`${PARCA} ${o.aktif ? SECILI : NORMAL}`}
            scroll={false}
          >
            {ayirici && (
              <span aria-hidden="true" className="absolute top-1.5 bottom-1.5 left-[-1px] w-px bg-separator" />
            )}
            {o.ikon && <Ikon ad={o.ikon} boyut={15} kalinlik={1.8} />}
            <span className="truncate">{o.etiket}</span>
            {o.sayi != null && o.sayi > 0 && (
              <span className="tnum text-[12px] font-normal text-label-secondary">{o.sayi}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Form içinde kullanılan, radyo düğmeleriyle çalışan segment kontrol (JS gerektirmez). */
export function SegmentRadyo({
  ad,
  secenekler,
  varsayilan,
  etiket,
  genis,
}: {
  ad: string;
  secenekler: { deger: string; etiket: ReactNode }[];
  varsayilan: string;
  etiket: string;
  genis?: boolean;
}) {
  return (
    <fieldset className={`${KAP} ${genis ? "flex w-full" : ""}`}>
      <legend className="sr-only">{etiket}</legend>
      {secenekler.map((s) => (
        <label
          key={s.deger}
          className={`${PARCA} cursor-pointer text-label active:opacity-70 has-checked:bg-segment has-checked:shadow-segment has-focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]`}
        >
          <input type="radio" name={ad} value={s.deger} defaultChecked={varsayilan === s.deger} className="sr-only" />
          <span className="truncate">{s.etiket}</span>
        </label>
      ))}
    </fieldset>
  );
}
