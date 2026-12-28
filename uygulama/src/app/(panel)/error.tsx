"use client";

import { useEffect } from "react";
import { Dugme, DugmeBaglanti } from "@/components/apple/Dugme";
import { BosDurum, Kart } from "@/components/apple/Yuzeyler";

/** Panel içindeki sayfalarda beklenmeyen hata: Apple tarzı boş durum. */
export default function PanelHatasi({
  error,
  retry,
  reset,
}: {
  error: unknown;
  /** Next 16.3+: sunucudan yeniden getirip yeniden çizer. */
  retry?: () => void;
  /** Eski API: hata durumunu temizleyip yeniden çizer. */
  reset?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const kod = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  return (
    <div className="mx-auto w-full max-w-[760px] animate-belir px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <Kart>
        <BosDurum
          ikon="uyari"
          baslik="Bir şeyler ters gitti"
          aciklama={
            <>
              Bu sayfa yüklenirken beklenmeyen bir hata oluştu. Verilerin güvende; tekrar denemek çoğu zaman yeter.
              {kod && <span className="mt-2 block font-mono text-[12px] text-label-tertiary">Kod: {kod}</span>}
            </>
          }
          eylem={
            <>
              <Dugme tur="dolu" ikon="yenile" onClick={() => (retry ?? reset)?.()}>
                Tekrar dene
              </Dugme>
              <DugmeBaglanti href="/" tur="gri">
                Genel Bakış
              </DugmeBaglanti>
            </>
          }
        />
      </Kart>
    </div>
  );
}
