import type { CSSProperties } from "react";
import { Ikon, type IkonAd } from "./Ikon";
import { GRADYAN, type RenkAd } from "./renk";

/** Apple tarzı squircle: köşe yarıçapı boyutun ~%22.5'i, dikey gradyan, üstte hafif parlaklık. */
function Squircle({
  boyut,
  ust,
  alt,
  children,
  className = "",
  etiket,
}: {
  boyut: number;
  ust: string;
  alt: string;
  children: React.ReactNode;
  className?: string;
  etiket?: string;
}) {
  const stil: CSSProperties = {
    width: boyut,
    height: boyut,
    borderRadius: boyut * 0.225,
    backgroundImage: `linear-gradient(180deg, ${ust} 0%, ${alt} 100%)`,
    boxShadow: `inset 0 0 0 0.5px rgba(255,255,255,.22), inset 0 -${Math.max(1, boyut / 40)}px ${Math.max(
      1,
      boyut / 20,
    )}px rgba(0,0,0,.14), 0 ${Math.max(1, boyut / 48)}px ${Math.max(2, boyut / 16)}px rgba(0,0,0,.14)`,
  };
  return (
    <span
      className={`relative inline-grid flex-none place-items-center overflow-hidden text-white ${className}`}
      style={stil}
      role={etiket ? "img" : undefined}
      aria-label={etiket}
      aria-hidden={etiket ? undefined : true}
    >
      <span
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,0) 55%)" }}
      />
      <span className="relative grid place-items-center">{children}</span>
    </span>
  );
}

/** Fikir Atölyesi uygulama simgesi: indigo → mavi squircle, ortada ince çizgili ampul. */
export function UygulamaSimgesi({ boyut = 28, className = "" }: { boyut?: number; className?: string }) {
  const g = Math.round(boyut * 0.62);
  const cizgi = boyut >= 64 ? 1.35 : 1.7;
  return (
    <Squircle boyut={boyut} ust="#5E5CE6" alt="#0A84FF" className={className} etiket="Fikir Atölyesi">
      <svg
        viewBox="0 0 24 24"
        width={g}
        height={g}
        fill="none"
        stroke="white"
        strokeWidth={cizgi}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9.3 17.3h5.4M10.1 20.2h3.8" />
        <path d="M12 3.6a5.9 5.9 0 0 0-3.6 10.6c.7.6 1 1.3 1 2.1v.4h5.2v-.4c0-.8.3-1.5 1-2.1A5.9 5.9 0 0 0 12 3.6Z" />
        {boyut >= 64 && <path d="M12 16.3v-3.6m-1.5-1.6 1.5 1.6 1.5-1.6" strokeWidth={cizgi * 0.85} opacity={0.85} />}
      </svg>
    </Squircle>
  );
}

const AGENT_GORUNUM: Record<string, { renk: RenkAd; ikon: IkonAd; ad: string }> = {
  kontrol: { renk: "indigo", ikon: "ag", ad: "Kontrol" },
  pazar: { renk: "teal", ikon: "grafik", ad: "Pazar Araştırma" },
  sistem: { renk: "green", ikon: "alet", ad: "Sistem Geliştirme" },
  frontend: { renk: "purple", ikon: "pencere", ad: "Frontend" },
  backend: { renk: "orange", ikon: "sunucu", ad: "Backend" },
};

export function agentGorunum(agent: string) {
  return AGENT_GORUNUM[agent] ?? { renk: "gray" as RenkAd, ikon: "pirilti" as IkonAd, ad: agent };
}

/** Agent simgesi: aynı squircle biçimi, agent'ın kendi renk gradyanıyla. */
export function AgentSimgesi({
  agent,
  boyut = 40,
  className = "",
}: {
  agent: string;
  boyut?: number;
  className?: string;
}) {
  const g = agentGorunum(agent);
  const [ust, alt] = GRADYAN[g.renk];
  return (
    <Squircle boyut={boyut} ust={ust} alt={alt} className={className} etiket={`${g.ad} agent'ı`}>
      <Ikon ad={g.ikon} boyut={Math.round(boyut * 0.56)} kalinlik={boyut >= 48 ? 1.5 : 1.8} />
    </Squircle>
  );
}

/** iOS Ayarlar'daki renkli küçük simge karoları. */
export function SimgeKaro({ ikon, renk, boyut = 29 }: { ikon: IkonAd; renk: RenkAd; boyut?: number }) {
  const [ust, alt] = GRADYAN[renk];
  return (
    <Squircle boyut={boyut} ust={ust} alt={alt}>
      <Ikon ad={ikon} boyut={Math.round(boyut * 0.62)} kalinlik={1.9} />
    </Squircle>
  );
}
