"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { isiCalistir } from "@/app/actions/zeka";
import { GonderDugmesi } from "@/components/apple/EylemFormu";

/**
 * Sıradaki bir işi hemen Claude'a veren düğme ("Şimdi çalıştır").
 * Claude başlatılamazsa nedeni düğmenin yanında görünür.
 */
export function CalistirDugmesi({ isId, etiket = "Şimdi çalıştır" }: { isId: number; etiket?: string }) {
  const router = useRouter();
  const [durum, eylem] = useActionState(isiCalistir, undefined);
  useEffect(() => {
    if (durum?.tamam) router.refresh();
  }, [durum, router]);
  return (
    <form action={eylem} className="inline-flex flex-wrap items-center gap-2">
      <input type="hidden" name="is_id" value={isId} />
      <GonderDugmesi tur="tonlu" boyut="kucuk" ikon="oynat" bekleyenMetin="Başlatılıyor">
        {etiket}
      </GonderDugmesi>
      {durum?.hata && (
        <span role="alert" className="max-w-72 text-[12px] leading-snug text-ink-red">
          {durum.hata}
        </span>
      )}
    </form>
  );
}
