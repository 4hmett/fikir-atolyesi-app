"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Dugme, type DugmeBoyutu, type DugmeTuru } from "./Dugme";
import { Cark } from "./Gostergeler";
import { Ikon, type IkonAd } from "./Ikon";

const KayitBaglami = createContext<number>(0);

/**
 * Sunucu eylemini çağırıp sayfayı yenileyen form.
 * Arka planda iş başlatan eylemler (araştırma, öneri) için: eylem hemen döner,
 * yenileme sonrası sayfa "Çalışıyor" durumunu gösterir.
 */
export function EylemFormu({
  eylem,
  alanlar,
  children,
  className = "",
  onay,
}: {
  eylem: (form: FormData) => Promise<void>;
  alanlar?: Record<string, string | number>;
  children: ReactNode;
  className?: string;
  onay?: string;
}) {
  const router = useRouter();
  const [kayit, setKayit] = useState(0);
  return (
    <KayitBaglami.Provider value={kayit}>
      <form
        className={className}
        onSubmit={(e) => {
          if (onay && !window.confirm(onay)) e.preventDefault();
        }}
        action={async (form) => {
          await eylem(form);
          setKayit(Date.now());
          router.refresh();
        }}
      >
        {alanlar &&
          Object.entries(alanlar).map(([k, v]) => <input key={k} type="hidden" name={k} value={String(v)} />)}
        {children}
      </form>
    </KayitBaglami.Provider>
  );
}

/** Gönder düğmesi: eylem sürerken çark gösterir ve pasifleşir. */
export function GonderDugmesi({
  children,
  bekleyenMetin,
  tur = "dolu",
  boyut = "orta",
  ikon,
  genis,
  disabled,
  className,
  name,
  value,
  etiket,
}: {
  children?: ReactNode;
  bekleyenMetin?: string;
  tur?: DugmeTuru;
  boyut?: DugmeBoyutu;
  ikon?: IkonAd;
  genis?: boolean;
  disabled?: boolean;
  className?: string;
  name?: string;
  value?: string;
  etiket?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Dugme
      type="submit"
      tur={tur}
      boyut={boyut}
      genis={genis}
      disabled={disabled || pending}
      className={className}
      name={name}
      value={value}
      aria-label={etiket}
      title={etiket}
    >
      {pending ? <Cark boyut={boyut === "kucuk" ? 13 : 15} /> : ikon && <Ikon ad={ikon} boyut={boyut === "kucuk" ? 15 : 17} kalinlik={1.9} />}
      {pending && bekleyenMetin ? bekleyenMetin : children}
    </Dugme>
  );
}

/** Kayıttan sonra kısa süre görünen "Kaydedildi" notu. EylemFormu içinde kullanılır. */
export function KayitDurumu({ metin = "Kaydedildi" }: { metin?: string }) {
  const kayit = useContext(KayitBaglami);
  const [gorunur, setGorunur] = useState(false);
  useEffect(() => {
    if (!kayit) return;
    setGorunur(true);
    const t = setTimeout(() => setGorunur(false), 2400);
    return () => clearTimeout(t);
  }, [kayit]);
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 text-[13px] text-ink-green transition-opacity duration-300 ${
        gorunur ? "opacity-100" : "opacity-0"
      }`}
    >
      {gorunur && (
        <>
          <Ikon ad="onay" boyut={15} kalinlik={2.2} />
          {metin}
        </>
      )}
    </span>
  );
}
