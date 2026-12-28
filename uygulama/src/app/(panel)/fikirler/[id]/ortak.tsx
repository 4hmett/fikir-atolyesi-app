import { notFound } from "next/navigation";
import { girisGerekli } from "@/lib/auth";
import { etiketListesi, fikirGetir, type Fikir } from "@/lib/fikirler";
import { goreceZaman } from "@/lib/zaman";
import { SegmentBaglanti } from "@/components/apple/Segment";
import { DurumRozeti } from "@/components/apple/Gostergeler";

export async function fikirYukle(params: Promise<{ id: string }>) {
  const k = await girisGerekli();
  const id = Number((await params).id);
  const f = Number.isFinite(id) ? fikirGetir(k.id, id) : null;
  if (!f) notFound();
  return { k, f };
}

export async function fikirBasligi(params: Promise<{ id: string }>, ek?: string) {
  const k = await girisGerekli();
  const f = fikirGetir(k.id, Number((await params).id));
  return { title: f ? (ek ? `${f.baslik} · ${ek}` : f.baslik) : "Fikir" };
}

export type FikirSekme = "genel" | "sohbet" | "pazar" | "ciktilar" | "gecmis" | "ayarlar";

/** Fikir detayının alt sayfaları: segment kontrol biçiminde gerçek bağlantılar. */
export function FikirSekmeleri({ id, aktif }: { id: number; aktif: FikirSekme }) {
  const kok = `/fikirler/${id}`;
  return (
    <SegmentBaglanti
      etiket="Fikir bölümleri"
      genis
      className="sm:inline-flex sm:w-auto"
      ogeler={[
        { href: kok, etiket: "Genel", aktif: aktif === "genel" },
        { href: `${kok}/sohbet`, etiket: "Sohbet", aktif: aktif === "sohbet" },
        { href: `${kok}/pazar`, etiket: "Pazar", aktif: aktif === "pazar" },
        { href: `${kok}/ciktilar`, etiket: "Çıktılar", aktif: aktif === "ciktilar" },
        { href: `${kok}/gecmis`, etiket: "Geçmiş", aktif: aktif === "gecmis" },
        { href: `${kok}/ayarlar`, etiket: "Fikir Ayarları", aktif: aktif === "ayarlar" },
      ]}
    />
  );
}

/** Büyük başlığın üstündeki durum ve etiket satırı. */
export function FikirUstBilgi({ f }: { f: Fikir }) {
  return (
    <>
      <DurumRozeti durum={f.durum} />
      {etiketListesi(f.etiketler).map((e) => (
        <span key={e} className="rounded-full bg-fill px-2 py-0.5 text-[12px] text-label-secondary">
          {e}
        </span>
      ))}
    </>
  );
}

export function fikirAltBaslik(f: Fikir) {
  return `Eklendi ${goreceZaman(f.olusturma)} · Son değişiklik ${goreceZaman(f.guncelleme)}`;
}
