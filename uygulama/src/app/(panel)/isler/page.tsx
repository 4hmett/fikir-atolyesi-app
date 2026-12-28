import { girisGerekli } from "@/lib/auth";
import { isleriGetir } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { Kart, BosDurum } from "@/components/apple/Yuzeyler";
import type { IkonAd } from "@/components/apple/Ikon";
import { IsListesi } from "@/components/IsOgeleri";
import { ClaudeGecmisi, ClaudeKarti } from "@/components/ClaudePaneli";
import { calisanGorev, gorevleriGetir } from "@/lib/claude-gorev";

export const metadata = { title: "İş Sırası" };

type SekmeId = "acik" | "tamam" | "iptal";

const SEKMELER: { id: SekmeId; ad: string; bos: { ikon: IkonAd; baslik: string; aciklama: string } }[] = [
  {
    id: "acik",
    ad: "Açık",
    bos: {
      ikon: "liste",
      baslik: "Sırada iş yok",
      aciklama: "Bir araştırma ya da öneri istediğinde Claude boştaysa hemen başlar; meşgulse iş burada bekler.",
    },
  },
  {
    id: "tamam",
    ad: "Tamamlanan",
    bos: { ikon: "onay", baslik: "Tamamlanan iş yok", aciklama: "Claude'un bitirdiği işler burada arşivlenir." },
  },
  {
    id: "iptal",
    ad: "İptal",
    bos: { ikon: "carpi", baslik: "İptal edilen iş yok", aciklama: "Sıradan çıkardığın işler burada görünür." },
  },
];

export default async function IsSirasi({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  const k = await girisGerekli();
  const { durum } = await searchParams;
  const sekme = SEKMELER.find((s) => s.id === durum) ?? SEKMELER[0];
  const isler = isleriGetir(k.id, sekme.id);
  const acikSayi = sekme.id === "acik" ? isler.length : isleriGetir(k.id, "acik").length;
  const calisan = calisanGorev(k.id);
  const gorevler = gorevleriGetir(k.id, 6).map((g) => ({
    id: g.id,
    tur: g.tur,
    komut: g.komut,
    tetikleyen: g.tetikleyen,
    durum: g.son_durum,
    zaman: goreceZaman(g.son_zaman),
    sonuc: g.son_sonuc,
    hata: g.son_hata,
    mesajSayisi: g.mesaj_sayisi,
  }));

  return (
    <Sayfa
      baslik="İş Sırası"
      altBaslik={calisan ? "Claude şu an çalışıyor" : acikSayi ? `${acikSayi} iş Claude'u bekliyor` : "Agent işleri burada sıraya girer"}
      ust={
        <SegmentBaglanti
          etiket="İş durumu"
          genis
          className="sm:inline-flex sm:w-auto"
          ogeler={SEKMELER.map((s) => ({
            href: s.id === "acik" ? "/isler" : `/isler?durum=${s.id}`,
            etiket: s.ad,
            aktif: s.id === sekme.id,
            sayi: s.id === "acik" ? acikSayi : undefined,
          }))}
        />
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {isler.length === 0 ? (
            <Kart>
              <BosDurum ikon={sekme.bos.ikon} baslik={sekme.bos.baslik} aciklama={sekme.bos.aciklama} />
            </Kart>
          ) : (
            <IsListesi isler={isler} calistirGoster={!calisan} />
          )}
          <div className="mt-8">
            <ClaudeGecmisi gorevler={gorevler} />
          </div>
        </div>

        <aside className="flex flex-col gap-4 -order-1 lg:sticky lg:top-[68px] lg:order-none lg:self-start">
          <ClaudeKarti
            acikIs={acikSayi}
            calisan={
              calisan
                ? { etkinlik: calisan.etkinlik, komut: calisan.komut, konusmaId: calisan.konusma_id ?? calisan.id }
                : null
            }
          />
        </aside>
      </div>
    </Sayfa>
  );
}
