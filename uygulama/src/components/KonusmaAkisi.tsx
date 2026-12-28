import type { ClaudeGorevi } from "@/lib/claude-gorev";
import { goreceZaman } from "@/lib/zaman";
import { SimgeKaro } from "@/components/apple/Simgeler";
import { BasitMarkdown } from "@/components/BasitMarkdown";
import { CanliDurum } from "@/components/ClaudePaneli";

/** Bir Claude konuşmasının mesajları (senin mesajın sağda, Claude'un yanıtı solda). */
export function KonusmaAkisi({ mesajlar, calisan }: { mesajlar: ClaudeGorevi[]; calisan: ClaudeGorevi | null }) {
  return (
    <ol className="flex flex-col gap-6 pb-2">
      {mesajlar.map((m) => (
        <li key={m.id} className="flex flex-col gap-3">
          <div className="flex flex-col items-end gap-1">
            <div className="max-w-[85%] rounded-[20px] rounded-br-[6px] bg-blue px-4 py-2.5 text-[15px] leading-snug whitespace-pre-line text-white">
              {m.tur === "isler" ? "Bekleyen işleri yap" : m.komut}
            </div>
            <span className="px-1 text-[11px] text-label-tertiary">
              {m.tetikleyen === "otomatik" ? "Otomatik" : "Sen"} · {goreceZaman(m.baslangic)}
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex-none">
              <SimgeKaro ikon="pirilti" renk="indigo" boyut={28} />
            </span>
            <div className="min-w-0 flex-1">
              {m.durum === "calisiyor" && calisan?.id === m.id ? (
                <CanliDurum ilkEtkinlik={m.etkinlik} />
              ) : (
                <div className="rounded-[20px] rounded-tl-[6px] bg-surface px-4 py-3.5 shadow-kart sm:px-5 sm:py-4">
                  {m.sonuc ? (
                    <BasitMarkdown metin={m.sonuc} />
                  ) : (
                    !m.hata && <p className="text-[15px] text-label-secondary">Yanıt yok.</p>
                  )}
                  {m.hata && (
                    <p
                      className={`text-[14px] ${m.sonuc ? "mt-3 hairline-t pt-3" : ""} ${m.durum === "durduruldu" ? "text-label-secondary" : "text-ink-red"}`}
                    >
                      {m.hata}
                    </p>
                  )}
                </div>
              )}
              {m.bitis && (
                <span className="mt-1 block px-1 text-[11px] text-label-tertiary">Claude · {goreceZaman(m.bitis)}</span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
