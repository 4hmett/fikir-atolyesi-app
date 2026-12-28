"use client";

import { useActionState } from "react";
import { arastirmaSikligiKaydetDurumlu } from "@/app/actions/fikir";
import { Dugme } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { Grup } from "@/components/apple/Liste";
import { SegmentRadyo } from "@/components/apple/Segment";
import { SonucMesaji } from "./HesapFormlari";

const SECENEKLER = [
  { deger: "saatlik", etiket: "Saatlik" },
  { deger: "gunluk", etiket: "Günlük" },
  { deger: "haftalik", etiket: "Haftalık" },
  { deger: "elle", etiket: "Elle" },
];

/** Pazar araştırması sıklığı ve saati. Sonuç (başarı ya da hata) sunucudan gelen yanıta göre gösterilir. */
export function SiklikFormu({ siklik, saat }: { siklik: string; saat: string }) {
  const [d, eylem, bekliyor] = useActionState(arastirmaSikligiKaydetDurumlu, undefined);
  const sk = d?.hata ? (d.degerler?.siklik ?? siklik) : siklik;
  const st = d?.hata ? (d.degerler?.saat ?? saat) : saat;

  return (
    <form action={eylem}>
      <Grup
        key={`${sk}-${st}-${d?.hata ?? ""}`}
        alt={
          <>
            Kontrol agent'ı fikirlerin için pazar araştırmasını bu sıklıkla iş sırasına ekler. Ham fikir,
            değerlendirilen ve devam eden fikirler araştırılır; beklemede, tamamlanan ve iptal edilenler araştırılmaz.
            Bir fikrin Pazar sekmesinden araştırmayı her zaman elle de başlatabilirsin.
          </>
        }
      >
        <div className="flex flex-col gap-2.5 px-4 py-3.5">
          <span className="text-[15px]">Sıklık</span>
          <SegmentRadyo ad="siklik" etiket="Araştırma sıklığı" varsayilan={sk} genis secenekler={SECENEKLER} />
        </div>
        <div className="flex items-center gap-3 pl-4">
          <div className="flex min-h-11 flex-1 items-center gap-3 py-1.5 pr-4 hairline-t">
            <label htmlFor="saat" className="flex-1 text-[15px]">
              Çalışma saati
              <span className="block text-[12px] text-label-secondary">Günlük ve haftalık araştırmalar için</span>
            </label>
            <input
              id="saat"
              name="saat"
              type="time"
              defaultValue={st}
              className="tnum rounded-[7px] bg-fill px-2.5 py-1 text-[15px] text-label outline-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
            />
          </div>
        </div>
      </Grup>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3 px-4 sm:px-0">
        <SonucMesaji d={d} />
        <Dugme type="submit" tur="dolu" disabled={bekliyor}>
          {bekliyor ? <Cark boyut={15} /> : <Ikon ad="onay" boyut={16} kalinlik={2.2} />}
          {bekliyor ? "Kaydediliyor" : "Kaydet"}
        </Dugme>
      </div>
    </form>
  );
}
