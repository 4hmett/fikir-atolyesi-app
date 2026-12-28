import { DugmeBaglanti } from "@/components/apple/Dugme";
import { BosDurum, Kart } from "@/components/apple/Yuzeyler";

export const metadata = { title: "Bulunamadı" };

/** Panel içinde var olmayan fikir, araştırma ya da agent. */
export default function PanelBulunamadi() {
  return (
    <div className="mx-auto w-full max-w-[760px] animate-belir px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <Kart>
        <BosDurum
          ikon="ara"
          baslik="Aradığın sayfa bulunamadı"
          aciklama="Silinmiş ya da taşınmış olabilir. Bağlantıyı kontrol et ya da Genel Bakış'a dön."
          eylem={
            <DugmeBaglanti href="/" tur="tonlu" ikon="ev">
              Genel Bakış'a dön
            </DugmeBaglanti>
          }
        />
      </Kart>
    </div>
  );
}
