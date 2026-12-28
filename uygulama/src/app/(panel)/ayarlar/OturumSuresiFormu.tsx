"use client";

import { useActionState, useRef } from "react";
import { oturumSuresiKaydet } from "@/app/actions/auth";
import { SimgeKaro } from "@/components/apple/Simgeler";
import { Cark } from "@/components/apple/Gostergeler";
import { SonucMesaji } from "./HesapFormlari";

/** Hareketsizlikte otomatik çıkış süresi. Seçim değişince hemen kaydedilir. */
export function OturumSuresiFormu({ sure, secenekler }: { sure: number; secenekler: { dk: number; ad: string }[] }) {
  const [d, eylem, bekliyor] = useActionState(oturumSuresiKaydet, undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={eylem}>
      <div className="flex items-center gap-3 pl-4">
        <SimgeKaro ikon="kilit" renk="orange" />
        <div className="flex min-h-11 flex-1 items-center gap-3 py-1.5 pr-3">
          <label htmlFor="sure" className="flex-1 text-[15px]">
            Otomatik çıkış
          </label>
          {bekliyor && <Cark boyut={14} className="text-label-secondary" />}
          <select
            id="sure"
            name="sure"
            defaultValue={String(sure)}
            onChange={() => form.current?.requestSubmit()}
            className="rounded-[7px] bg-fill px-2.5 py-1 text-[15px] text-label outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
          >
            {secenekler.map((s) => (
              <option key={s.dk} value={s.dk}>
                {s.ad}
              </option>
            ))}
          </select>
        </div>
      </div>
      {d && (
        <div className="px-4 pb-2">
          <SonucMesaji d={d} />
        </div>
      )}
    </form>
  );
}
