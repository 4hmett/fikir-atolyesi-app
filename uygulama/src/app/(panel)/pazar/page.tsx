import { girisGerekli } from "@/lib/auth";
import { ayarGetir } from "@/lib/fikirler";
import { arastirmalariGetir, calisanVarMi, isleriGetir } from "@/lib/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, BosDurum, Not } from "@/components/apple/Yuzeyler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { Ikon } from "@/components/apple/Ikon";
import { ArastirmaSatiri } from "@/components/ArastirmaOgeleri";

export const metadata = { title: "Pazar Araştırması" };

const SIKLIK: Record<string, string> = {
  saatlik: "saatte bir",
  gunluk: "günde bir",
  haftalik: "haftada bir",
  elle: "yalnızca sen başlattığında",
};

export default async function PazarSayfasi({ searchParams }: { searchParams: Promise<{ goster?: string }> }) {
  const k = await girisGerekli();
  const { goster } = await searchParams;
  const tumu = arastirmalariGetir(k.id);
  const siradaki = isleriGetir(k.id, "acik").filter((i) => i.tur === "arastirma").length;
  const calisiyor = calisanVarMi(k.id);
  const siklik = ayarGetir(k.id, "arastirma_sikligi", "gunluk");
  const saat = ayarGetir(k.id, "arastirma_saati", "09:00");

  // Varsayılan: her fikrin en güncel raporu. "tumu" ile tüm geçmiş.
  const sadeceSon = goster !== "tumu";
  const gorulen = new Set<number>();
  const liste = sadeceSon
    ? tumu.filter((a) => {
        if (gorulen.has(a.fikir_id)) return false;
        gorulen.add(a.fikir_id);
        return true;
      })
    : tumu;

  return (
    <Sayfa
      baslik="Pazar Araştırması"
      altBaslik={
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <Ikon ad="saat" boyut={15} kalinlik={1.8} />
          Otomatik araştırma {SIKLIK[siklik] ?? siklik}
          {(siklik === "gunluk" || siklik === "haftalik") && ` · ${saat}`}
        </span>
      }
      eylemler={
        <>
          <CalismaIzleyici aktif={calisiyor} />
          <DugmeBaglanti href="/ayarlar#pazar" tur="gri" boyut="kucuk" ikon="ayarlar">
            <span className="hidden sm:inline">Sıklık</span>
          </DugmeBaglanti>
        </>
      }
    >
      {siradaki > 0 && (
        <Not
          ikon="saat"
          renk="orange"
          baslik={`${siradaki} araştırma iş sırasında`}
          className="mb-5"
          eylem={
            <DugmeBaglanti href="/isler" tur="tonlu" boyut="kucuk">
              İş Sırası
            </DugmeBaglanti>
          }
        >
          İş Sırası'nda “Çalıştır”a basarak hemen başlatabilirsin.
        </Not>
      )}

      {tumu.length === 0 ? (
        <Kart>
          <BosDurum
            ikon="grafik"
            baslik="Henüz pazar araştırması yok"
            aciklama="Yeni bir fikir eklediğinde Kontrol agent'ı araştırmayı iş sırasına ekler. Bir fikrin Pazar sekmesinden elle de ekleyebilirsin."
            eylem={
              <DugmeBaglanti href="/fikirler" tur="tonlu">
                Fikirlere git
              </DugmeBaglanti>
            }
          />
        </Kart>
      ) : (
        <>
          <SegmentBaglanti
            etiket="Gösterim"
            className="mb-5"
            ogeler={[
              { href: "/pazar", etiket: "Fikir başına en güncel", aktif: sadeceSon },
              { href: "/pazar?goster=tumu", etiket: "Tüm raporlar", aktif: !sadeceSon, sayi: tumu.length },
            ]}
          />
          <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
            {liste.map((a, i) => (
              <ArastirmaSatiri key={a.id} a={a} ilk={i === 0} />
            ))}
          </ul>
          <p className="mt-2 px-4 text-[13px] text-label-secondary">
            Halkadaki sayı risk puanıdır (0–100). Düşük puan yeşil, yüksek puan kırmızı gösterilir.
          </p>
        </>
      )}
    </Sayfa>
  );
}
