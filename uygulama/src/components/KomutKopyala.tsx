"use client";

import { useRef, useState } from "react";
import { Dugme } from "@/components/apple/Dugme";
import { Ikon } from "@/components/apple/Ikon";

/** Claude'a söylenecek cümleyi gösterir; "Kopyala" ile panoya alır, olmazsa metni seçer. */
export function KomutKopyala({ metin, className = "" }: { metin: string; className?: string }) {
  const kutu = useRef<HTMLSpanElement>(null);
  const [durum, setDurum] = useState<"bos" | "kopyalandi" | "secildi">("bos");

  function sec() {
    const el = kutu.current;
    if (!el) return;
    const aralik = document.createRange();
    aralik.selectNodeContents(el);
    const secim = window.getSelection();
    secim?.removeAllRanges();
    secim?.addRange(aralik);
  }

  async function kopyala() {
    try {
      if (!navigator.clipboard) throw new Error("Pano yok");
      await navigator.clipboard.writeText(metin);
      setDurum("kopyalandi");
    } catch {
      sec();
      setDurum("secildi");
    }
    setTimeout(() => setDurum("bos"), 2400);
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span
        ref={kutu}
        className="min-w-0 flex-1 basis-56 rounded-[8px] bg-fill px-3 py-2 text-[14px] font-medium select-all"
      >
        {metin}
      </span>
      <Dugme type="button" tur="tonlu" boyut="kucuk" onClick={kopyala} aria-label="Cümleyi kopyala">
        <Ikon ad={durum === "kopyalandi" ? "onay" : "belge"} boyut={15} kalinlik={1.9} />
        {durum === "kopyalandi" ? "Kopyalandı" : "Kopyala"}
      </Dugme>
      <span role="status" className="sr-only">
        {durum === "kopyalandi" ? "Panoya kopyalandı" : durum === "secildi" ? "Metin seçildi, Ctrl+C ile kopyala" : ""}
      </span>
      {durum === "secildi" && (
        <span className="w-full text-[12px] text-label-secondary">Metin seçildi; kopyalamak için Ctrl+C’ye bas.</span>
      )}
    </div>
  );
}
