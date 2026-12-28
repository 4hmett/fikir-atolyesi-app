import Link from "next/link";
import type { Arastirma } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { Cark, Halka, Rozet, riskRengi } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import type { RenkAd } from "@/components/apple/renk";

export const ARASTIRMA_DURUMU: Record<string, { ad: string; renk: RenkAd }> = {
  bekliyor: { ad: "Sırada", renk: "gray" },
  calisiyor: { ad: "Araştırılıyor", renk: "blue" },
  tamam: { ad: "Tamamlandı", renk: "green" },
  hata: { ad: "Hata", renk: "red" },
};

export const TETIKLEYEN: Record<string, string> = {
  sen: "Sen başlattın",
  kontrol: "Kontrol agent'ı başlattı",
  zamanlayici: "Zamanlanmış araştırma",
};

export function ArastirmaDurumRozeti({ durum }: { durum: string }) {
  const d = ARASTIRMA_DURUMU[durum] ?? { ad: durum, renk: "gray" as RenkAd };
  return (
    <Rozet renk={d.renk} nokta={durum !== "calisiyor"}>
      {durum === "calisiyor" && <Cark boyut={11} />}
      {d.ad}
    </Rozet>
  );
}

/** Risk halkası ya da çalışırken çark. */
export function RiskSimgesi({ a, boyut = 40 }: { a: Arastirma; boyut?: number }) {
  if (a.durum === "calisiyor" || a.durum === "bekliyor") {
    return (
      <span className="grid flex-none place-items-center rounded-full bg-fill text-label-secondary" style={{ width: boyut, height: boyut }}>
        <Cark boyut={Math.round(boyut * 0.42)} />
      </span>
    );
  }
  if (a.durum === "hata") {
    return (
      <span className="grid flex-none place-items-center rounded-full bg-red/12 text-red" style={{ width: boyut, height: boyut }}>
        <Ikon ad="uyari" boyut={Math.round(boyut * 0.5)} kalinlik={1.8} />
      </span>
    );
  }
  return (
    <Halka
      deger={a.risk_puani ?? 0}
      renk={riskRengi(a.risk_puani)}
      boyut={boyut}
      kalinlik={Math.max(4, Math.round(boyut * 0.12))}
      etiket={`Risk puanı ${a.risk_puani ?? "yok"}`}
    >
      <span className="tnum font-bold" style={{ fontSize: Math.round(boyut * 0.3) }}>
        {a.risk_puani ?? "–"}
      </span>
    </Halka>
  );
}

/** Gruplanmış listede tek araştırma satırı. */
export function ArastirmaSatiri({ a, ilk, fikriGoster = true }: { a: Arastirma; ilk: boolean; fikriGoster?: boolean }) {
  const ozet =
    a.durum === "hata"
      ? a.hata ?? "Araştırma tamamlanamadı."
      : a.durum === "tamam"
        ? a.ozet ?? `${a.rakipler.length} rakip · ${a.pazar_yerleri.length} pazar yeri · ${a.riskler.length} risk`
        : "Pazar yerleri ve rakipler taranıyor…";
  return (
    <li>
      <Link
        href={`/pazar/${a.id}`}
        className="flex items-center gap-3.5 pl-4 outline-none transition-colors duration-150 hover:bg-fill/50 focus-visible:bg-fill active:bg-fill-2"
      >
        <RiskSimgesi a={a} boyut={40} />
        <div className={`flex min-w-0 flex-1 items-center gap-3 py-3 pr-4 ${ilk ? "" : "hairline-t"}`}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium">
              {fikriGoster ? a.fikir_baslik : `Araştırma · ${goreceZaman(a.baslangic)}`}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-label-secondary">{ozet}</p>
            <p className="mt-1 text-[12px] text-label-tertiary">
              {TETIKLEYEN[a.tetikleyen] ?? a.tetikleyen}
              {fikriGoster && ` · ${goreceZaman(a.baslangic)}`}
            </p>
          </div>
          <span className="hidden sm:block">
            <ArastirmaDurumRozeti durum={a.durum} />
          </span>
          <Ikon ad="sag" boyut={14} kalinlik={2.2} className="text-label-tertiary" />
        </div>
      </Link>
    </li>
  );
}
