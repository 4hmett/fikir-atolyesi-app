import { AGENTLER } from "./agent-tanimlari";

export type DurumRengi = "gray" | "orange" | "blue" | "yellow" | "green" | "red";

export const DURUMLAR = [
  { id: "fikir", ad: "Ham fikir", renk: "gray" },
  { id: "deger", ad: "Değerlendiriliyor", renk: "yellow" },
  { id: "aktif", ad: "Devam ediyor", renk: "blue" },
  { id: "bekle", ad: "Beklemede", renk: "orange" },
  { id: "tamam", ad: "Tamamlandı", renk: "green" },
  { id: "iptal", ad: "İptal edildi", renk: "red" },
] as const satisfies readonly { id: string; ad: string; renk: DurumRengi }[];

export type DurumId = (typeof DURUMLAR)[number]["id"];
export type Durum = (typeof DURUMLAR)[number];

export const durumBul = (id: string): Durum => DURUMLAR.find((d) => d.id === id) ?? DURUMLAR[0];
export const gecerliDurum = (id: string): id is DurumId => DURUMLAR.some((d) => d.id === id);

/** Geçmiş kayıtlarındaki "kaynak" alanının okunur adı (sen, claude ya da agent kimliği). */
export const KAYNAK_AD: Record<string, string> = {
  sen: "Sen",
  claude: "Claude",
  zamanlayici: "Zamanlayıcı",
  ...Object.fromEntries(AGENTLER.map((a) => [a.id, `${a.ad} agent'ı`])),
};
export const kaynakAd = (k: string) => KAYNAK_AD[k] ?? k;
