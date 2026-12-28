import Link from "next/link";
import { calisanVarMi, fikirArastirmalari, fikirdeAcikIs } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { arastirmaBaslat } from "@/app/actions/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, BosDurum, Not } from "@/components/apple/Yuzeyler";
import { Cark } from "@/components/apple/Gostergeler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { SiraDugmesi } from "@/components/SiraDugmesi";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { AgentSimgesi } from "@/components/apple/Simgeler";
import { GrupBasligi } from "@/components/apple/Liste";
import { ArastirmaSatiri, RiskSimgesi, TETIKLEYEN } from "@/components/ArastirmaOgeleri";
import { FikirSekmeleri, FikirUstBilgi, fikirBasligi, fikirYukle } from "../ortak";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params, "Pazar");
}

function Sayac({ deger, etiket }: { deger: number; etiket: string }) {
  return (
    <div className="flex flex-col">
      <span className="tnum text-[22px] leading-none font-bold tracking-[-0.02em]">{deger}</span>
      <span className="mt-1 text-[12px] text-label-secondary">{etiket}</span>
    </div>
  );
}

export default async function FikirPazar({ params }: Props) {
  const { k, f } = await fikirYukle(params);
  const arastirmalar = fikirArastirmalari(k.id, f.id);
  const acikIs = fikirdeAcikIs(k.id, f.id, "arastirma");
  const calisiyor = calisanVarMi(k.id);
  const son = arastirmalar[0] ?? null;
  const sonTamam = arastirmalar.find((a) => a.durum === "tamam") ?? null;
  const surenVar = arastirmalar.some((a) => a.durum === "calisiyor" || a.durum === "bekliyor");

  const baslatDugmesi = (
    <SiraDugmesi
      eylem={arastirmaBaslat}
      alanlar={{ fikir_id: f.id }}
      acikIs={acikIs}
      disabled={surenVar}
      tur="dolu"
      boyut="orta"
      ikon="yenile"
    >
      Şimdi araştır
    </SiraDugmesi>
  );

  return (
    <Sayfa
      baslik={f.baslik}
      geri={{ href: "/fikirler", etiket: "Fikirler" }}
      ustBilgi={<FikirUstBilgi f={f} />}
      altBaslik="Pazar yerleri, rakipler, fiyatlar ve riskler"
      eylemler={<CalismaIzleyici aktif={calisiyor} metin={surenVar ? "Araştırılıyor" : "Çalışıyor"} />}
      ust={<FikirSekmeleri id={f.id} aktif="pazar" />}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AgentSimgesi agent="pazar" boyut={36} />
            <div>
              <p className="text-[15px] font-semibold">Pazar Araştırma agent'ı</p>
              <p className="text-[13px] text-label-secondary">
                {son ? `Son araştırma ${goreceZaman(son.baslangic)}` : "Bu fikir henüz araştırılmadı"}
              </p>
            </div>
          </div>
          {baslatDugmesi}
        </div>
        {acikIs && (
          <Not ikon="saat" renk="orange" baslik="Araştırma iş sırasında">
            Claude başka bir iş bitirince “Şimdi çalıştır”a basarak hemen başlatabilirsin; rapor buraya gelir. Tüm işler için <Link href="/isler" className="text-blue hover:underline">İş Sırası</Link>’na bak.
          </Not>
        )}

        {surenVar && (
          <Kart className="flex items-center gap-4 px-5 py-4">
            <span className="grid size-11 place-items-center rounded-full bg-blue/12 text-blue">
              <Cark boyut={20} />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold">Araştırma sürüyor</p>
              <p className="text-[13px] text-label-secondary">
                Agent pazar yerlerine karar veriyor, rakipleri ve fiyatları topluyor. Bitince bu sayfa kendiliğinden yenilenir.
              </p>
            </div>
          </Kart>
        )}

        {son?.durum === "hata" && (
          <Not ikon="uyari" renk="red" baslik="Son araştırma tamamlanamadı">
            {son.hata ?? "Bilinmeyen bir hata oluştu."} Tekrar denemek için “Şimdi araştır”a bas.
          </Not>
        )}

        {sonTamam && (
          <section className="rounded-[20px] bg-surface p-5 shadow-widget sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <RiskSimgesi a={sonTamam} boyut={104} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-label-secondary">
                  En güncel rapor · {goreceZaman(sonTamam.bitis ?? sonTamam.baslangic)}
                </p>
                <p className="mt-1 text-[15px] leading-relaxed">
                  {sonTamam.ozet ?? "Rapor özeti yok. Ayrıntılar için raporu aç."}
                </p>
                <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                  <Sayac deger={sonTamam.pazar_yerleri.length} etiket="Pazar yeri" />
                  <Sayac deger={sonTamam.rakipler.length} etiket="Rakip" />
                  <Sayac deger={sonTamam.riskler.length} etiket="Risk" />
                  <Sayac deger={sonTamam.ozellikler.filter((o) => o.oncelik === "sart").length} etiket="Olmazsa olmaz" />
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 pt-4 hairline-t">
              <span className="text-[13px] text-label-secondary">{TETIKLEYEN[sonTamam.tetikleyen] ?? ""}</span>
              <DugmeBaglanti href={`/pazar/${sonTamam.id}`} tur="tonlu" boyut="kucuk">
                Raporu aç
              </DugmeBaglanti>
            </div>
          </section>
        )}

        {arastirmalar.length === 0 ? (
          <Kart>
            <BosDurum
              ikon="grafik"
              baslik="Henüz pazar araştırması yok"
              aciklama="Agent fikrini yorumlar, hangi pazar yerlerine bakacağına kendisi karar verir; rakipleri, fiyatları ve riskleri çıkarır."
            />
          </Kart>
        ) : (
          <section>
            <GrupBasligi>Tüm araştırmalar</GrupBasligi>
            <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              {arastirmalar.map((a, i) => (
                <ArastirmaSatiri key={a.id} a={a} ilk={i === 0} fikriGoster={false} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Sayfa>
  );
}
