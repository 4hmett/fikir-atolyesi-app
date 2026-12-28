"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Cark } from "./Gostergeler";

/**
 * Bir araştırma ya da agent çalışırken "Çalışıyor" göstergesini gösterir,
 * /api/durum'u 3 saniyede bir sorar; iş bitince sayfayı yeniler.
 */
export function CalismaIzleyici({ aktif, metin = "Çalışıyor" }: { aktif: boolean; metin?: string }) {
  const router = useRouter();

  useEffect(() => {
    if (!aktif) return;
    let bitti = false;
    const zamanlayici = setInterval(async () => {
      try {
        const r = await fetch("/api/durum", { cache: "no-store" });
        if (r.status === 401) {
          // Oturum düşmüş: yoklamayı bırak ve giriş sayfasına git.
          bitti = true;
          clearInterval(zamanlayici);
          router.replace("/giris");
          return;
        }
        if (!r.ok) return;
        const veri = (await r.json()) as { calisiyor?: boolean };
        if (!bitti && !veri.calisiyor) {
          bitti = true;
          clearInterval(zamanlayici);
          router.refresh();
        }
      } catch {
        // Ağ hatası: bir sonraki turda yeniden denenir.
      }
    }, 3000);
    return () => {
      bitti = true;
      clearInterval(zamanlayici);
    };
  }, [aktif, router]);

  if (!aktif) return null;
  return (
    <span
      role="status"
      className="inline-flex h-7 flex-none items-center gap-1.5 rounded-full bg-fill pr-3 pl-2.5 text-[13px] font-medium text-label-secondary"
    >
      <Cark boyut={14} />
      {metin}
    </span>
  );
}
