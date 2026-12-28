import Link from "next/link";
import type { Is, IsTuru } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { isIptal } from "@/app/actions/zeka";
import { Rozet } from "@/components/apple/Gostergeler";
import { AgentSimgesi, agentGorunum } from "@/components/apple/Simgeler";
import { EylemFormu, GonderDugmesi } from "@/components/apple/EylemFormu";
import { Ikon, type IkonAd } from "@/components/apple/Ikon";
import type { RenkAd } from "@/components/apple/renk";
import { CalistirDugmesi } from "./CalistirDugmesi";

/** Claude uygulamasında söylenecek cümle. */
export const CLAUDE_KOMUTU = "Fikir Atölyesi'ndeki bekleyen işleri yap";

export const IS_TURU: Record<IsTuru, { ad: string; ikon: IkonAd }> = {
  arastirma: { ad: "Pazar araştırması", ikon: "grafik" },
  fikir_onerisi: { ad: "Fikir önerisi", ikon: "pirilti" },
  sistem_onerisi: { ad: "Sistem önerisi", ikon: "alet" },
};

export const IS_TETIKLEYEN: Record<string, string> = {
  sen: "Sen ekledin",
  kontrol: "Kontrol agent'ı ekledi",
  zamanlayici: "Zamanlanmış",
};

export const IS_DURUMU: Record<Is["durum"], { ad: string; renk: RenkAd }> = {
  bekliyor: { ad: "Sırada", renk: "orange" },
  alindi: { ad: "Claude'da", renk: "blue" },
  tamam: { ad: "Tamamlandı", renk: "green" },
  iptal: { ad: "İptal", renk: "gray" },
};

export function acikMi(i: Pick<Is, "durum">) {
  return i.durum === "bekliyor" || i.durum === "alindi";
}

/** "Sırada · 5 dk önce" rozeti. */
export function SiradaRozeti({ is: i }: { is: Is }) {
  const d = IS_DURUMU[i.durum];
  return (
    <Rozet renk={d.renk} nokta>
      {d.ad} · {goreceZaman(i.olusturma)}
    </Rozet>
  );
}

/** Açık bir işi iptal eden küçük bağlantı biçimli düğme. */
export function IsIptalDugmesi({ isId, etiket = "İptal" }: { isId: number; etiket?: string }) {
  return (
    <EylemFormu eylem={isIptal} alanlar={{ is_id: isId }} onay="Bu iş sıradan çıkarılsın mı?">
      <GonderDugmesi tur="duz" boyut="kucuk" bekleyenMetin="İptal ediliyor">
        {etiket}
      </GonderDugmesi>
    </EylemFormu>
  );
}

/** İş sırası satırı (gruplanmış liste içinde). */
export function IsSatiri({
  is: i,
  ilk,
  fikriGoster = true,
  iptalGoster = true,
  calistirGoster = true,
}: {
  is: Is;
  ilk: boolean;
  fikriGoster?: boolean;
  iptalGoster?: boolean;
  /** Bekleyen işte "Şimdi çalıştır" düğmesi (Claude o an boşsa). */
  calistirGoster?: boolean;
}) {
  const tur = IS_TURU[i.tur] ?? { ad: i.tur, ikon: "pirilti" as IkonAd };
  const agent = agentGorunum(i.agent);
  const zaman = i.bitis && !acikMi(i) ? i.bitis : i.olusturma;
  return (
    <li className="flex items-start gap-3.5 pl-4">
      <span className="flex-none py-3">
        <AgentSimgesi agent={i.agent} boyut={34} />
      </span>
      <div className={`flex min-w-0 flex-1 flex-wrap items-start gap-x-3 gap-y-2 py-3 pr-4 ${ilk ? "" : "hairline-t"}`}>
        <div className="min-w-0 flex-1 basis-56">
          <p className="flex items-center gap-1.5 text-[15px] font-medium">
            <Ikon ad={tur.ikon} boyut={14} kalinlik={1.9} className="flex-none text-label-secondary" />
            <span className="truncate">{tur.ad}</span>
          </p>
          {fikriGoster && i.fikir_id != null && (
            <Link
              href={`/fikirler/${i.fikir_id}`}
              className="mt-0.5 block truncate text-[13px] text-blue outline-none hover:underline focus-visible:underline"
            >
              {i.fikir_baslik ?? `Fikir #${i.fikir_id}`}
            </Link>
          )}
          {i.sonuc && <p className="mt-1 line-clamp-3 text-[13px] leading-snug text-label-secondary">{i.sonuc}</p>}
          <p className="mt-1 text-[12px] text-label-tertiary">
            {agent.ad} · {IS_TETIKLEYEN[i.tetikleyen] ?? i.tetikleyen} · {goreceZaman(zaman)}
          </p>
        </div>
        <div className="flex flex-none flex-wrap items-center justify-end gap-1">
          {calistirGoster && i.durum === "bekliyor" && <CalistirDugmesi isId={i.id} etiket="Çalıştır" />}
          <Rozet renk={IS_DURUMU[i.durum]?.renk ?? "gray"} nokta>
            {IS_DURUMU[i.durum]?.ad ?? i.durum}
          </Rozet>
          {iptalGoster && acikMi(i) && <IsIptalDugmesi isId={i.id} />}
        </div>
      </div>
    </li>
  );
}

/** Gruplanmış iş listesi bloğu. */
export function IsListesi({
  isler,
  fikriGoster = true,
  calistirGoster = true,
}: {
  isler: Is[];
  fikriGoster?: boolean;
  calistirGoster?: boolean;
}) {
  return (
    <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
      {isler.map((i, n) => (
        <IsSatiri key={i.id} is={i} ilk={n === 0} fikriGoster={fikriGoster} calistirGoster={calistirGoster} />
      ))}
    </ul>
  );
}
