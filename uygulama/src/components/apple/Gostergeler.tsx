import type { ReactNode } from "react";
import { durumBul } from "@/lib/durumlar";
import { durumRengi, murekkepVar, renkVar, zeminVar, type RenkAd } from "./renk";

/** Kapsül rozet: renk %15 zemin + okunaklı renkli yazı. */
export function Rozet({
  renk = "gray",
  children,
  nokta,
  className = "",
}: {
  renk?: RenkAd;
  children: ReactNode;
  nokta?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex h-[22px] flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${className}`}
      style={{ backgroundColor: zeminVar(renk), color: murekkepVar(renk) }}
    >
      {nokta && <span className="size-1.5 rounded-full" style={{ backgroundColor: renkVar(renk) }} />}
      {children}
    </span>
  );
}

export function DurumRozeti({ durum }: { durum: string }) {
  return (
    <Rozet renk={durumRengi(durum)} nokta>
      {durumBul(durum).ad}
    </Rozet>
  );
}

/** Renkli küçük nokta (durum göstergesi). */
export function Nokta({ renk, boyut = 8 }: { renk: RenkAd; boyut?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block flex-none rounded-full"
      style={{ width: boyut, height: boyut, backgroundColor: renkVar(renk) }}
    />
  );
}

/** Activity Rings benzeri ilerleme halkası. */
export function Halka({
  deger,
  renk = "blue",
  boyut = 44,
  kalinlik,
  children,
  etiket,
}: {
  deger: number;
  renk?: RenkAd;
  boyut?: number;
  kalinlik?: number;
  children?: ReactNode;
  etiket?: string;
}) {
  const k = kalinlik ?? Math.max(3.5, Math.round(boyut * 0.12));
  const r = (boyut - k) / 2;
  const cevre = 2 * Math.PI * r;
  const d = Math.max(0, Math.min(100, deger));
  const dolu = (cevre * d) / 100;
  return (
    <span
      className="relative inline-grid flex-none place-items-center"
      style={{ width: boyut, height: boyut }}
      role="img"
      aria-label={etiket ?? `%${Math.round(d)}`}
    >
      <svg width={boyut} height={boyut} viewBox={`0 0 ${boyut} ${boyut}`} className="-rotate-90" aria-hidden="true">
        <circle cx={boyut / 2} cy={boyut / 2} r={r} fill="none" stroke={zeminVar(renk, 20)} strokeWidth={k} />
        {d > 0 && (
          <circle
            cx={boyut / 2}
            cy={boyut / 2}
            r={r}
            fill="none"
            stroke={renkVar(renk)}
            strokeWidth={k}
            strokeLinecap="round"
            strokeDasharray={`${dolu} ${cevre}`}
            style={{ transition: "stroke-dasharray 400ms cubic-bezier(.2,.8,.2,1)" }}
          />
        )}
      </svg>
      {children && <span className="absolute inset-0 grid place-items-center">{children}</span>}
    </span>
  );
}

/** 4px kapsül ilerleme çubuğu. */
export function IlerlemeCubugu({ deger, renk = "blue", className = "" }: { deger: number; renk?: RenkAd; className?: string }) {
  const d = Math.max(0, Math.min(100, deger));
  return (
    <span
      className={`block h-1 overflow-hidden rounded-full ${className}`}
      style={{ backgroundColor: zeminVar(renk, 18) }}
      role="progressbar"
      aria-valuenow={d}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="block h-full rounded-full" style={{ width: `${d}%`, backgroundColor: renkVar(renk) }} />
    </span>
  );
}

/** macOS dönen çark: 12 çubuk. */
export function Cark({ boyut = 16, className = "" }: { boyut?: number; className?: string }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" className={`flex-none ${className}`} aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x="11"
          y="2"
          width="2"
          height="6"
          rx="1"
          fill="currentColor"
          transform={`rotate(${i * 30} 12 12)`}
          style={{ animation: "cark 1s linear infinite", animationDelay: `${(i - 12) / 12}s` }}
        />
      ))}
    </svg>
  );
}

/** Nabız gibi atan nokta. */
export function NabizNokta({ renk = "blue" }: { renk?: RenkAd }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-2 flex-none rounded-full"
      style={{ backgroundColor: renkVar(renk), animation: "nabiz 1.4s ease-in-out infinite" }}
    />
  );
}

/** 1–5 arası seviye göstergesi (risk). */
export function SeviyeCubuklari({ seviye, renk }: { seviye: number; renk: RenkAd }) {
  return (
    <span className="inline-flex items-end gap-[3px]" role="img" aria-label={`5 üzerinden ${seviye}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="w-[5px] rounded-[2px]"
          style={{ height: 6 + i * 2.5, backgroundColor: i <= seviye ? renkVar(renk) : "var(--c-fill-2)" }}
        />
      ))}
    </span>
  );
}

/** Risk puanına göre renk. */
export function riskRengi(puan: number | null | undefined): RenkAd {
  if (puan == null) return "gray";
  if (puan < 34) return "green";
  if (puan < 67) return "orange";
  return "red";
}

export function seviyeRengi(s: number): RenkAd {
  return s <= 2 ? "green" : s === 3 ? "orange" : "red";
}
