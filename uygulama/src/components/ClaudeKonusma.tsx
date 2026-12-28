"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { claudeyaYanitVer, claudeyiDurdur } from "@/app/actions/claude";
import { fikirSohbetiBaslat } from "@/app/actions/proje";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";

/**
 * Konuşmanın altındaki yazma kutusu (Mesajlar tarzı).
 * Enter gönderir, Shift+Enter yeni satır. Claude çalışırken kilitlenir ve Durdur gösterilir.
 */
export function YanitKutusu({
  konusmaId,
  fikirId,
  calisiyor,
  devamEdilebilir,
  yerTutucu,
}: {
  /** Var olan konuşmaya yanıt. Verilmezse `fikirId` için yeni bir sohbet başlatılır. */
  konusmaId?: number;
  fikirId?: number;
  calisiyor: boolean;
  devamEdilebilir: boolean;
  yerTutucu?: string;
}) {
  const router = useRouter();
  const [d, eylem, bekliyor] = useActionState(konusmaId ? claudeyaYanitVer : fikirSohbetiBaslat, undefined);
  const [metin, setMetin] = useState("");
  const [durduruluyor, setDurduruluyor] = useState(false);
  const alan = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (d?.tamam) {
      setMetin("");
      if (!konusmaId && fikirId && d.degerler?.id) router.push(`/fikirler/${fikirId}/sohbet?k=${d.degerler.id}`);
      else router.refresh();
    } else if (d?.hata && d.degerler?.komut) setMetin(d.degerler.komut);
  }, [d, router, konusmaId, fikirId]);

  // Yazdıkça kutu büyüsün (en fazla ~8 satır).
  useEffect(() => {
    const t = alan.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 200)}px`;
  }, [metin]);

  const kilitli = calisiyor || bekliyor || !devamEdilebilir;
  const gonderilebilir = !kilitli && metin.trim().length > 0;

  return (
    <div className="sticky bottom-[calc(52px+env(safe-area-inset-bottom))] z-10 -mx-4 bg-gradient-to-t from-[var(--c-bg)] via-[var(--c-bg)] to-transparent px-4 pt-6 pb-4 sm:mx-0 sm:px-0 lg:bottom-0">
      {d?.hata && <p role="alert" className="mb-2 px-1 text-[13px] text-ink-red">{d.hata}</p>}
      {calisiyor ? (
        <div className="flex items-center gap-3 rounded-[22px] bg-surface px-4 py-2.5 shadow-kart">
          <Cark boyut={15} className="flex-none text-label-secondary" />
          <p className="min-w-0 flex-1 text-[15px] text-label-secondary">Claude yanıt yazıyor…</p>
          <button
            type="button"
            disabled={durduruluyor}
            onClick={async () => {
              if (!window.confirm("Claude'un çalışması durdurulsun mu?")) return;
              setDurduruluyor(true);
              await claudeyiDurdur(new FormData());
              setDurduruluyor(false);
              router.refresh();
            }}
            className="flex-none rounded-full px-2 text-[14px] font-medium text-ink-red outline-none hover:opacity-80 disabled:opacity-40"
          >
            Durdur
          </button>
        </div>
      ) : (
        <form ref={form} action={eylem} className="flex items-end gap-2 rounded-[22px] bg-surface py-1.5 pr-1.5 pl-4 shadow-kart">
          {konusmaId ? (
            <input type="hidden" name="konusma_id" value={konusmaId} />
          ) : (
            <input type="hidden" name="fikir_id" value={fikirId} />
          )}
          <textarea
            ref={alan}
            name="komut"
            rows={1}
            maxLength={4000}
            value={metin}
            disabled={kilitli}
            onChange={(e) => setMetin(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (gonderilebilir) form.current?.requestSubmit();
              }
            }}
            aria-label="Claude'a yanıt"
            placeholder={devamEdilebilir ? (yerTutucu ?? "Claude'a yanıt yaz…") : "Bu konuşma devam ettirilemiyor"}
            className="max-h-[200px] min-h-[34px] flex-1 resize-none bg-transparent py-[7px] text-[15px] leading-snug text-label outline-none placeholder:text-label-tertiary"
          />
          <button
            type="submit"
            disabled={!gonderilebilir}
            aria-label="Gönder"
            title="Gönder (Enter)"
            className="grid size-[32px] flex-none place-items-center rounded-full bg-blue text-white transition-opacity outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] disabled:opacity-30"
          >
            {bekliyor ? <Cark boyut={15} /> : <Ikon ad="sag" boyut={17} kalinlik={2.6} className="-rotate-90" />}
          </button>
        </form>
      )}
      <p className="mt-1.5 px-1 text-center text-[11px] text-label-tertiary">
        Enter ile gönder · Shift+Enter yeni satır · Claude önceki mesajları hatırlar
      </p>
    </div>
  );
}

/** Sayfa açılınca konuşmanın en altına kaydırır. */
export function SonaKaydir({ anahtar }: { anahtar: string }) {
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [anahtar]);
  return null;
}
