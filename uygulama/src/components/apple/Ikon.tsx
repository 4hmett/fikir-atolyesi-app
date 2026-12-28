// SF Symbols benzeri ince çizgili simgeler (24×24, 1.6 çizgi, yuvarlak uçlar).
import type { ReactNode } from "react";

const nokta = (cx: number, cy: number, r = 0.95) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
);

const SIMGELER = {
  ev: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M6 9.2V19a1 1 0 0 0 1 1h3.5v-5.2h3V20H17a1 1 0 0 0 1-1V9.2" />
    </>
  ),
  ampul: (
    <>
      <path d="M9.2 17.6h5.6M10 20.5h4" />
      <path d="M12 3.5a6 6 0 0 0-3.7 10.7c.7.6 1.1 1.4 1.1 2.3v.3h5.2v-.3c0-.9.4-1.7 1.1-2.3A6 6 0 0 0 12 3.5Z" />
    </>
  ),
  grafik: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="m5 16 4.5-5 3.5 3 6-7" />
      <path d="M15 7h4v4" />
    </>
  ),
  gelenKutusu: (
    <>
      <path d="M3.5 13.5 6 6.3A2 2 0 0 1 7.9 5h8.2A2 2 0 0 1 18 6.3l2.5 7.2" />
      <path d="M3.5 13.5V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4.5h-5a3.5 3.5 0 0 1-7 0Z" />
    </>
  ),
  islemci: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2.6" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3" />
    </>
  ),
  ayarlar: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  arti: <path d="M12 5v14M5 12h14" />,
  ara: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  sag: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  sol: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  asagi: <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />,
  liste: (
    <>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      {nokta(4.8, 6.5, 1.1)}
      {nokta(4.8, 12, 1.1)}
      {nokta(4.8, 17.5, 1.1)}
    </>
  ),
  izgara: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  saat: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  onay: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  carpi: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  cop: (
    <>
      <path d="M4.5 6.5h15M9.5 6.5v-2h5v2" />
      <path d="m6.5 6.5.9 12.2a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12.2" />
      <path d="M10 10.5v6M14 10.5v6" />
    </>
  ),
  klasor: (
    <path d="M3.5 7.5a2 2 0 0 1 2-2h3.8a2 2 0 0 1 1.4.6l1.4 1.4h6.4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />
  ),
  uyari: (
    <>
      <path d="M10.3 4.4a2 2 0 0 1 3.4 0l7 12.1a2 2 0 0 1-1.7 3H5a2 2 0 0 1-1.7-3Z" />
      <path d="M12 9.5v4" />
      {nokta(12, 16.6)}
    </>
  ),
  bilgi: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      {nokta(12, 8)}
    </>
  ),
  anahtar: (
    <>
      <circle cx="8" cy="15.5" r="4" />
      <path d="m10.9 12.6 8.6-8.6M16.5 7l2.5 2.5M14 9.5l2 2" />
    </>
  ),
  cikis: (
    <>
      <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" />
      <path d="M10 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </>
  ),
  kisi: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </>
  ),
  kilit: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  magaza: (
    <>
      <path d="m4 9.5 1.5-5h13l1.5 5" />
      <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
      <path d="M5.5 12.2v7.3h13v-7.3M10 19.5v-4h4v4" />
    </>
  ),
  etiket: (
    <>
      <path d="M3.5 12.1V5.5a2 2 0 0 1 2-2h6.6a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8l-6.6 6.6a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4Z" />
      <circle cx="8" cy="8" r="1.3" />
    </>
  ),
  disBaglanti: (
    <>
      <path d="m10 14 9.5-9.5M13.5 4.5h6v6" />
      <path d="M18.5 14v4.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2H10" />
    </>
  ),
  yildirim: <path d="M13 3.5 5.5 13.5h6l-1 7 7.5-10h-6Z" />,
  yenile: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4.5v4h-4" />
    </>
  ),
  pirilti: (
    <>
      <path d="m11 3.5 1.7 5 5 1.7-5 1.7-1.7 5-1.7-5-5-1.7 5-1.7Z" />
      <path d="m18 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" />
    </>
  ),
  belge: (
    <>
      <path d="M6.5 3.5h7l4 4v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M13.5 3.5v4h4M8.5 12.5h7M8.5 16h5" />
    </>
  ),
  kalkan: <path d="m12 3.5 7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6Z" />,
  hedef: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.8" />
      {nokta(12, 12, 1.4)}
    </>
  ),
  takvim: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  ag: (
    <>
      <circle cx="12" cy="5.5" r="2.2" />
      <circle cx="5.5" cy="18" r="2.2" />
      <circle cx="18.5" cy="18" r="2.2" />
      <path d="M11 7.5 6.6 16M13 7.5l4.4 8.5M7.7 18h8.6" />
    </>
  ),
  pencere: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9h17M9.5 9v10.5" />
    </>
  ),
  sunucu: (
    <>
      <rect x="4" y="4.5" width="16" height="6.2" rx="1.8" />
      <rect x="4" y="13.3" width="16" height="6.2" rx="1.8" />
      {nokta(7.6, 7.6, 1)}
      {nokta(7.6, 16.4, 1)}
      <path d="M11 7.6h5.5M11 16.4h5.5" />
    </>
  ),
  alet: (
    <path d="M14.6 6.2a4 4 0 0 0-5.3 5L4.1 16.4a1.9 1.9 0 0 0 2.7 2.7l5.2-5.2a4 4 0 0 0 5-5.3l-2.4 2.4-2.1-.6-.6-2.1Z" />
  ),
  dunya: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5s1.1-5.9 3.5-8.5Z" />
    </>
  ),
  yildiz: <path d="m12 3.8 2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7Z" />,
  kisiler: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19a6 6 0 0 1 12 0" />
      <path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 13.6A6 6 0 0 1 21 19" />
    </>
  ),
  fiyat: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.4 5.8 4.3 0 1.3-1.2 2.1-3 2.1-1.4 0-2.5-.6-3-1.5M12 6v1.8M12 16.3V18" />
    </>
  ),
  daire: <circle cx="12" cy="12" r="8.5" />,
  oynat: <path d="M8 5.5v13l10.5-6.5Z" />,
  kalem: (
    <>
      <path d="m4.5 19.5 1-4L16 5a2.1 2.1 0 0 1 3 3L8.5 18.5Z" />
      <path d="m14.5 6.5 3 3" />
    </>
  ),
  ucNokta: (
    <>
      {nokta(6, 12, 1.4)}
      {nokta(12, 12, 1.4)}
      {nokta(18, 12, 1.4)}
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IkonAd = keyof typeof SIMGELER;

export function Ikon({
  ad,
  boyut = 20,
  kalinlik = 1.6,
  className = "",
  etiket,
}: {
  ad: IkonAd;
  boyut?: number;
  kalinlik?: number;
  className?: string;
  etiket?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={boyut}
      height={boyut}
      fill="none"
      stroke="currentColor"
      strokeWidth={kalinlik}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
      aria-hidden={etiket ? undefined : true}
      role={etiket ? "img" : undefined}
      aria-label={etiket}
    >
      {SIMGELER[ad]}
    </svg>
  );
}
