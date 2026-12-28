import { PROJE_ASAMA_ADLARI } from "@/lib/proje-asamalari";
import { Ikon } from "@/components/apple/Ikon";

/** Projeye başla akışının aşamaları: Sorular → Plan → Prototip → Geliştirme. */
export function ProjeAsamalari({ asama, kompakt }: { asama: string | null; kompakt?: boolean }) {
  const i = PROJE_ASAMA_ADLARI.findIndex((a) => a.id === asama);
  return (
    <ol className={`grid grid-cols-4 gap-1.5 ${kompakt ? "" : "sm:gap-2"}`} aria-label="Proje aşamaları">
      {PROJE_ASAMA_ADLARI.map((a, j) => {
        const bitti = i > j;
        const simdi = i === j;
        return (
          <li key={a.id} aria-current={simdi ? "step" : undefined} className="min-w-0">
            <div className={`h-1 rounded-full ${bitti ? "bg-green" : simdi ? "bg-blue" : "bg-fill-2"}`} />
            <p
              className={`mt-1.5 flex items-center gap-1 truncate text-[12px] font-semibold ${
                simdi ? "text-ink-blue" : bitti ? "text-label" : "text-label-tertiary"
              }`}
            >
              {bitti && <Ikon ad="onay" boyut={12} kalinlik={2.6} className="flex-none text-green" />}
              {a.ad}
            </p>
            {!kompakt && <p className="truncate text-[11px] text-label-tertiary">{a.aciklama}</p>}
          </li>
        );
      })}
    </ol>
  );
}
