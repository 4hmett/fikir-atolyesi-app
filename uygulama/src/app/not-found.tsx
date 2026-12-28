import { DugmeBaglanti } from "@/components/apple/Dugme";
import { UygulamaSimgesi } from "@/components/apple/Simgeler";

export const metadata = { title: "Bulunamadı" };

/** Uygulama genelinde eşleşmeyen adresler. */
export default function Bulunamadi() {
  return (
    <div className="grid min-h-ekran place-items-center px-4 py-12">
      <div className="flex w-full max-w-[380px] animate-belir flex-col items-center text-center">
        <UygulamaSimgesi boyut={72} />
        <p className="tnum mt-6 text-[13px] font-semibold tracking-[0.04em] text-label-tertiary">404</p>
        <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.022em]">Sayfa bulunamadı</h1>
        <p className="mt-1.5 text-[15px] text-label-secondary">
          Bu adreste bir sayfa yok. Silinmiş ya da taşınmış olabilir.
        </p>
        <DugmeBaglanti href="/" tur="dolu" ikon="ev" className="mt-6">
          Genel Bakış'a dön
        </DugmeBaglanti>
      </div>
    </div>
  );
}
