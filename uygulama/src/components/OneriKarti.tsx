import Link from "next/link";
import type { Oneri } from "@/lib/zeka";
import { kaynakAd } from "@/lib/durumlar";
import { goreceZaman } from "@/lib/zaman";
import { oneriKabul, oneriReddet } from "@/app/actions/zeka";
import { AgentSimgesi, agentGorunum } from "@/components/apple/Simgeler";
import { Rozet } from "@/components/apple/Gostergeler";
import { EylemFormu, GonderDugmesi } from "@/components/apple/EylemFormu";
import { Ikon } from "@/components/apple/Ikon";
import type { RenkAd } from "@/components/apple/renk";

export const ONERI_TURU: Record<string, { ad: string; renk: RenkAd }> = {
  adim: { ad: "Adım", renk: "blue" },
  karar: { ad: "Karar", renk: "indigo" },
  risk: { ad: "Risk", renk: "red" },
  firsat: { ad: "Fırsat", renk: "green" },
  sistem: { ad: "Sistem", renk: "purple" },
};

/** Gelen kutusu tarzı öneri kartı; bekleyen önerilerde kabul / ret düğmeleri. */
export function OneriKarti({ o, fikriGoster = true }: { o: Oneri; fikriGoster?: boolean }) {
  const tur = ONERI_TURU[o.tur] ?? { ad: o.tur, renk: "gray" as RenkAd };
  const agentAdi = kaynakAd(o.agent) !== o.agent ? kaynakAd(o.agent) : agentGorunum(o.agent).ad;
  return (
    <article className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
      <div className="flex gap-3.5 p-4 sm:p-5">
        <AgentSimgesi agent={o.agent} boyut={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-label-secondary">
            <span className="font-semibold text-label">{agentAdi}</span>
            {fikriGoster && o.fikir_id && o.fikir_baslik && (
              <>
                <Ikon ad="sag" boyut={11} kalinlik={2.4} className="text-label-tertiary" />
                <Link href={`/fikirler/${o.fikir_id}`} className="max-w-[260px] truncate text-blue hover:underline">
                  {o.fikir_baslik}
                </Link>
              </>
            )}
            <span className="tnum ml-auto">{goreceZaman(o.olusturma)}</span>
          </div>
          <div className="mt-2 flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-[17px] leading-snug font-semibold tracking-[-0.012em]">{o.baslik}</h3>
            <Rozet renk={tur.renk} nokta>
              {tur.ad}
            </Rozet>
          </div>
          <p className="mt-1.5 max-w-[72ch] text-[15px] leading-relaxed whitespace-pre-line text-label-secondary">
            {o.metin}
          </p>
          {o.durum !== "bekliyor" && (
            <div className="mt-3">
              {o.durum === "kabul" && o.fikir_id == null ? (
                // Sistem önerisi: kod değişikliği gerektirir, Claude Code'da uygulanır.
                o.uygulanma ? (
                  <div className="flex flex-col gap-1.5">
                    <Rozet renk="green">
                      <Ikon ad="onay" boyut={12} kalinlik={2.4} /> Uygulandı · {goreceZaman(o.uygulanma)}
                    </Rozet>
                    {o.uygulama_notu && <p className="text-[13px] text-label-secondary">{o.uygulama_notu}</p>}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <Rozet renk="orange" nokta>
                      Kabul edildi · Uygulanmayı bekliyor
                    </Rozet>
                    <p className="max-w-[72ch] text-[13px] text-label-secondary">
                      Kod değişikliği gerektirir. Claude Code&apos;da bu uygulamanın klasöründe “Kabul edilen sistem
                      önerilerini uygula” dediğinde Claude bu öneriyi görür ve bitince burada “Uygulandı” görünür.
                    </p>
                  </div>
                )
              ) : o.durum === "kabul" ? (
                <Rozet renk="green">
                  <Ikon ad="onay" boyut={12} kalinlik={2.4} /> Kabul edildi
                </Rozet>
              ) : (
                <Rozet renk="gray">
                  <Ikon ad="carpi" boyut={11} kalinlik={2.4} /> Reddedildi
                </Rozet>
              )}
            </div>
          )}
        </div>
      </div>

      {o.durum === "bekliyor" && (
        // macOS bildirim düğmeleri gibi: altta ayrı eylem şeridi, sağa hizalı
        <div className="flex flex-wrap items-center justify-end gap-2 bg-fill/30 px-4 py-3 hairline-t sm:px-5">
          <span className="mr-auto hidden text-[13px] text-label-secondary sm:block">
            {o.tur === "adim"
              ? "Kabul edersen fikre yeni adım olarak eklenir."
              : o.fikir_id == null
                ? "Kabul edersen Claude Code'da uygulanmak üzere bekler."
                : "Kararını ver"}
          </span>
          <EylemFormu eylem={oneriReddet} alanlar={{ oneri_id: o.id }}>
            <GonderDugmesi tur="gri" ikon="carpi">
              Reddet
            </GonderDugmesi>
          </EylemFormu>
          <EylemFormu eylem={oneriKabul} alanlar={{ oneri_id: o.id }}>
            <GonderDugmesi tur="dolu" ikon="onay">
              {o.tur === "adim" ? "Kabul et ve adım ekle" : "Kabul et"}
            </GonderDugmesi>
          </EylemFormu>
        </div>
      )}
    </article>
  );
}
