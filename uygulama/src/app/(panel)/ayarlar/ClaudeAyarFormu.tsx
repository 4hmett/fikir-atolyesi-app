"use client";

import { useActionState } from "react";
import { claudeAyariKaydet, claudeKilidiniKaldir } from "@/app/actions/claude";
import { Dugme } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { Grup } from "@/components/apple/Liste";
import { SegmentRadyo } from "@/components/apple/Segment";
import { Anahtar } from "@/components/apple/Anahtar";
import { SonucMesaji } from "./HesapFormlari";

const MODELLER = [
  { deger: "sonnet", etiket: "Sonnet" },
  { deger: "opus", etiket: "Opus" },
];

/** Ücret riski görüldüğünde Claude kilitlenir; neden gösterilir ve kilit buradan kaldırılır. */
function UcretKilidi({ neden }: { neden: string }) {
  const [d, eylem, bekliyor] = useActionState(claudeKilidiniKaldir, undefined);
  return (
    <form action={eylem} className="mb-6">
      <div role="alert" className="rounded-[12px] bg-red/12 px-4 py-3.5 text-[13px] leading-snug">
        <p className="flex items-center gap-1.5 text-[15px] font-semibold text-ink-red">
          <Ikon ad="kilit" boyut={15} kalinlik={2} /> Claude ücret koruması için kilitlendi
        </p>
        <p className="mt-1 text-label-secondary">{neden}</p>
        <p className="mt-1 text-label-secondary">
          Kilit açıkken Claude panelden hiç başlatılmaz ve otomatik çalıştırma kapalıdır. Nedeni giderdiysen kilidi kaldırabilirsin.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
          <SonucMesaji d={d} />
          <Dugme type="submit" tur="gri" disabled={bekliyor}>
            {bekliyor ? <Cark boyut={15} /> : null}
            Kilidi kaldır
          </Dugme>
        </div>
      </div>
    </form>
  );
}

/** Claude'un panelden çalışma ayarları: otomatik çalıştırma ve model. */
export function ClaudeAyarFormu({
  otomatik,
  model,
  bulundu,
  kilit,
  otomatikNeden,
}: {
  otomatik: boolean;
  model: string;
  bulundu: boolean;
  kilit: string | null;
  otomatikNeden: string | null;
}) {
  const [d, eylem, bekliyor] = useActionState(claudeAyariKaydet, undefined);
  return (
    <>
    {kilit && <UcretKilidi neden={kilit} />}
    <form action={eylem}>
      <Grup
        baslik="Panelden çalıştırma"
        alt={
          bulundu
            ? "Claude, bu bilgisayardaki Claude Code ile aboneliğinle çalışır; ek ücret yoktur, kullanım hakkından düşer. Sonnet hakkını daha az tüketir."
            : "Bu bilgisayarda Claude Code bulunamadı. Claude masaüstü uygulaması kurulu ve oturum açık olmalı."
        }
      >
        <label className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2">
          <span className="flex-1 text-[15px]">
            Bekleyen işleri otomatik yap
            <span className="mt-0.5 block text-[13px] leading-snug text-label-secondary">
              Sıraya iş girince Claude kendiliğinden başlar (en sık 15 dakikada bir, günde en fazla 12 kez; art arda
              hata olursa kendini kapatır)
            </span>
            {otomatikNeden && (
              <span className="mt-1 block text-[13px] leading-snug text-ink-orange">{otomatikNeden}</span>
            )}
          </span>
          <Anahtar name="claude_otomatik" value="1" defaultChecked={otomatik} />
        </label>
        <div className="flex flex-col gap-2.5 px-4 py-3.5 hairline-t">
          <span className="text-[15px]">Model</span>
          <SegmentRadyo ad="claude_modeli" etiket="Claude modeli" varsayilan={model} genis secenekler={MODELLER} />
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
    </>
  );
}
