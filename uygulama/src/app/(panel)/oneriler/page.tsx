import { girisGerekli } from "@/lib/auth";
import { agentCalisiyorMu, calisanVarMi, isleriGetir, onerileriGetir, type OneriDurumu } from "@/lib/zeka";
import { sistemOnerisiIste } from "@/app/actions/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { Kart, BosDurum } from "@/components/apple/Yuzeyler";
import { SiraDugmesi } from "@/components/SiraDugmesi";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { AgentSimgesi } from "@/components/apple/Simgeler";
import { OneriKarti } from "@/components/OneriKarti";
import type { IkonAd } from "@/components/apple/Ikon";

export const metadata = { title: "Öneriler" };

const SEKMELER: { id: OneriDurumu; ad: string; bos: { ikon: IkonAd; baslik: string; aciklama: string } }[] = [
  {
    id: "bekliyor",
    ad: "Bekleyen",
    bos: {
      ikon: "gelenKutusu",
      baslik: "Gelen kutusu boş",
      aciklama: "Agent'lar fikirlerin ya da sistem için öneri ürettiğinde onayın için burada bekler.",
    },
  },
  {
    id: "kabul",
    ad: "Kabul",
    bos: { ikon: "onay", baslik: "Kabul edilen öneri yok", aciklama: "Kabul ettiğin öneriler burada arşivlenir." },
  },
  {
    id: "red",
    ad: "Reddedilen",
    bos: { ikon: "carpi", baslik: "Reddedilen öneri yok", aciklama: "Reddettiğin öneriler burada arşivlenir." },
  },
];

export default async function OnerilerSayfasi({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  const k = await girisGerekli();
  const { durum } = await searchParams;
  const sekme = SEKMELER.find((s) => s.id === durum) ?? SEKMELER[0];
  const oneriler = onerileriGetir(k.id, sekme.id);
  const bekleyenSayi = sekme.id === "bekliyor" ? oneriler.length : onerileriGetir(k.id, "bekliyor").length;
  const acikSistemIsi = isleriGetir(k.id, "acik").find((i) => i.tur === "sistem_onerisi") ?? null;
  const calisiyor = calisanVarMi(k.id);
  const sistemCalisiyor = agentCalisiyorMu(k.id, "sistem");

  return (
    <Sayfa
      baslik="Öneriler"
      altBaslik={bekleyenSayi ? `${bekleyenSayi} öneri onayını bekliyor` : "Agent'lardan gelen öneriler"}
      eylemler={<CalismaIzleyici aktif={calisiyor} />}
      ust={
        <SegmentBaglanti
          etiket="Öneri durumu"
          genis
          className="sm:inline-flex sm:w-auto"
          ogeler={SEKMELER.map((s) => ({
            href: s.id === "bekliyor" ? "/oneriler" : `/oneriler?durum=${s.id}`,
            etiket: s.ad,
            aktif: s.id === sekme.id,
            sayi: s.id === "bekliyor" ? bekleyenSayi : undefined,
          }))}
        />
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-3">
          {oneriler.length === 0 ? (
            <Kart>
              <BosDurum ikon={sekme.bos.ikon} baslik={sekme.bos.baslik} aciklama={sekme.bos.aciklama} />
            </Kart>
          ) : (
            oneriler.map((o) => <OneriKarti key={o.id} o={o} />)
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[68px] lg:self-start">
          <Kart className="p-5">
            <div className="flex items-center gap-3">
              <AgentSimgesi agent="sistem" boyut={40} />
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold">Sistem Geliştirme</h2>
                <p className="text-[13px] text-label-secondary">Bu uygulama için öneriler</p>
              </div>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-label-secondary">
              Agent sistemin nasıl kullanıldığına bakar ve uygulamayı geliştirecek öneriler üretir. Sonuçlar “Sistem” türünde buraya gelir.
            </p>
            <SiraDugmesi
              eylem={sistemOnerisiIste}
              acikIs={acikSistemIsi}
              disabled={sistemCalisiyor}
              genis
              className="mt-4"
            >
              Sistem için öneri iste
            </SiraDugmesi>
          </Kart>
        </aside>
      </div>
    </Sayfa>
  );
}
