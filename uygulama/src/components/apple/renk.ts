import { durumBul } from "@/lib/durumlar";

export type RenkAd = "gray" | "orange" | "blue" | "yellow" | "green" | "red" | "teal" | "indigo" | "purple";

const GECERLI = new Set<string>(["gray", "orange", "blue", "yellow", "green", "red", "teal", "indigo", "purple"]);

// durumBul(id).renk bir tasarım token adıdır; eski biçim gelirse durum kimliğinden eşlenir.
const DURUM_YEDEK: Record<string, RenkAd> = {
  fikir: "gray",
  deger: "yellow",
  aktif: "blue",
  bekle: "orange",
  tamam: "green",
  iptal: "red",
};

export function durumRengi(id: string): RenkAd {
  const r = String(durumBul(id).renk);
  if (GECERLI.has(r)) return r as RenkAd;
  return DURUM_YEDEK[id] ?? "gray";
}

export function gecerliRenk(r: string | undefined | null, yedek: RenkAd = "gray"): RenkAd {
  return r && GECERLI.has(r) ? (r as RenkAd) : yedek;
}

/** Sistem rengi (dolgu, simge, halka). */
export const renkVar = (r: RenkAd) => `var(--c-${r})`;
/** Yazı için okunaklı ton. */
export const murekkepVar = (r: RenkAd) => `var(--ink-${r})`;
/** Rengin saydam zemini (rozet, tonlu düğme). */
export const zeminVar = (r: RenkAd, yuzde = 15) => `color-mix(in srgb, var(--c-${r}) ${yuzde}%, transparent)`;

/** Agent squircle gradyanları (üst → alt). */
export const GRADYAN: Record<RenkAd, [string, string]> = {
  indigo: ["#8381F7", "#4F4CCB"],
  teal: ["#5FDAEC", "#1D97B0"],
  green: ["#62DD82", "#23A047"],
  purple: ["#D586F5", "#9B3DCC"],
  orange: ["#FFB547", "#F27A00"],
  blue: ["#5AA9FF", "#0062D6"],
  red: ["#FF7A72", "#D9261C"],
  yellow: ["#FFDD4D", "#F0B400"],
  gray: ["#AEAEB2", "#6C6C70"],
};
