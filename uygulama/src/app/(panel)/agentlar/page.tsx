import Link from "next/link";
import { girisGerekli } from "@/lib/auth";
import { AGENTLER } from "@/lib/agent-tanimlari";
import { agentOzetleri, calisanVarMi, isleriGetir } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { AgentSimgesi } from "@/components/apple/Simgeler";
import { Not } from "@/components/apple/Yuzeyler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { Ikon } from "@/components/apple/Ikon";
import { AgentDurumRozeti } from "@/components/AgentDurumu";

export const metadata = { title: "Agent'lar" };

export default async function AgentlarSayfasi() {
  const k = await girisGerekli();
  const ozetler = agentOzetleri(k.id);
  const acikIsler = isleriGetir(k.id, "acik");
  const calisiyor = calisanVarMi(k.id);
  const sistemde = AGENTLER.filter((a) => a.calismaYeri === "sistem");
  const gelistirmede = AGENTLER.filter((a) => a.calismaYeri === "gelistirme");

  const kart = (a: (typeof AGENTLER)[number]) => {
    const o = ozetler.find((x) => x.agent === a.id);
    return (
      <li key={a.id}>
        <Link
          href={`/agentlar/${a.id}`}
          className="flex h-full flex-col rounded-[20px] bg-surface p-5 shadow-widget outline-none transition-transform duration-150 ease-out active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
        >
          <div className="flex items-start justify-between gap-3">
            <AgentSimgesi agent={a.id} boyut={52} />
            <AgentDurumRozeti calisiyor={!!o?.calisiyor} son={o?.son ?? null} />
          </div>
          <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{a.ad}</h2>
          <p className="mt-0.5 mb-4 line-clamp-2 text-[13px] leading-snug text-label-secondary">{a.rol}</p>

          <dl className="mt-auto grid grid-cols-2 gap-3 pt-3 text-[12px] hairline-t">
            <div className="min-w-0">
              <dt className="text-label-tertiary">Açık iş</dt>
              <dd className="tnum truncate text-[15px] font-semibold">
                {a.calismaYeri === "sistem" ? acikIsler.filter((i) => i.agent === a.id).length : "—"}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-label-tertiary">Son çalışma</dt>
              <dd className="truncate text-[15px] font-semibold">{o?.son ? goreceZaman(o.son.baslangic) : "Hiç çalışmadı"}</dd>
            </div>
          </dl>
          {o?.son?.ozet && (
            <p className="mt-3 line-clamp-2 rounded-[10px] bg-fill px-3 py-2 text-[12px] leading-snug text-label-secondary">
              {o.son.ozet}
            </p>
          )}
        </Link>
      </li>
    );
  };

  return (
    <Sayfa
      baslik="Agent'lar"
      altBaslik="Birbiriyle çalışan yapay zekâ ekibin. Kontrol agent'ı diğerlerini yönetir."
      eylemler={<CalismaIzleyici aktif={calisiyor} />}
    >
      <Not
        ikon="pirilti"
        renk="indigo"
        baslik={acikIsler.length ? `İş sırasında ${acikIsler.length} iş var` : "Agent'lar Claude oturumunda çalışır"}
        className="mb-6"
        eylem={
          <DugmeBaglanti href="/isler" tur="tonlu" boyut="kucuk">
            İş Sırası
          </DugmeBaglanti>
        }
      >
        Bir iş istediğinde Claude boştaysa hemen, aboneliğinle başlar; meşgulse iş sırada bekler.
      </Not>

      <section>
        <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.017em]">Sistemde çalışanlar</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{sistemde.map(kart)}</ul>
      </section>

      <section className="mt-10">
        <div className="mb-3">
          <h2 className="text-[22px] font-semibold tracking-[-0.017em]">Geliştirme ekibi</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-label-secondary">
            <Ikon ad="bilgi" boyut={14} kalinlik={1.8} />
            Bu agent'lar Claude Code içinde çalışır ve yalnızca bu sistemi düzenler.
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{gelistirmede.map(kart)}</ul>
      </section>
    </Sayfa>
  );
}
