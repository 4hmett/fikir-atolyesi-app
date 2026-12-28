import { girisGerekli } from "@/lib/auth";
import { fikirOlustur } from "@/app/actions/fikir";
import { AracCubugu } from "@/components/apple/AracCubugu";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { GonderDugmesi } from "@/components/apple/EylemFormu";
import { AgentSimgesi } from "@/components/apple/Simgeler";
import { GrupBasligi } from "@/components/apple/Liste";

export const metadata = { title: "Yeni Fikir" };

function SatirAlan({ children, ilk }: { children: React.ReactNode; ilk?: boolean }) {
  return (
    <div className="pl-4">
      <div className={`flex flex-col gap-1 py-3 pr-4 sm:flex-row sm:items-start sm:gap-4 ${ilk ? "" : "hairline-t"}`}>
        {children}
      </div>
    </div>
  );
}

export default async function YeniFikir() {
  await girisGerekli();

  return (
    <>
      <AracCubugu baslik="Yeni Fikir" geri={{ href: "/fikirler", etiket: "Fikirler" }} />
      <div className="mx-auto w-full max-w-[640px] animate-belir px-4 pt-2 pb-16 sm:px-8">
        {/* macOS sheet görünümü */}
        <form action={fikirOlustur} className="overflow-hidden rounded-[20px] bg-bg shadow-sheet">
          <div className="flex flex-col items-center bg-surface px-6 pt-7 pb-6 text-center hairline-b">
            <h1 className="text-[22px] font-semibold tracking-[-0.017em]">Yeni Fikir</h1>
            <p className="mt-1 max-w-sm text-[13px] text-label-secondary">
              Kısaca yazman yeterli. Ayrıntıları sonra ekleyebilirsin.
            </p>
          </div>

          <div className="flex flex-col gap-6 px-4 py-6 sm:px-6">
            <section>
              <GrupBasligi>Fikir</GrupBasligi>
              <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                <SatirAlan ilk>
                  <label htmlFor="baslik" className="sr-only">
                    Başlık
                  </label>
                  <input
                    id="baslik"
                    name="baslik"
                    required
                    autoFocus
                    maxLength={160}
                    className="alan-satir text-[17px] font-medium"
                    placeholder="Başlık — örn. Kafeler için stok takibi"
                  />
                </SatirAlan>
                <SatirAlan>
                  <label htmlFor="aciklama" className="sr-only">
                    Açıklama
                  </label>
                  <textarea
                    id="aciklama"
                    name="aciklama"
                    rows={6}
                    className="alan-satir resize-none leading-relaxed"
                    placeholder="Kimin hangi sorununu çözüyor? Nasıl para kazanır? Aklındaki ilk müşteri kim?"
                  />
                </SatirAlan>
              </div>
            </section>

            <section>
              <GrupBasligi>Ayrıntılar</GrupBasligi>
              <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                <div className="pl-4">
                  <label htmlFor="etiketler" className="flex min-h-11 items-center gap-4 py-2 pr-4">
                    <span className="w-28 flex-none text-[15px]">Etiketler</span>
                    <input
                      id="etiketler"
                      name="etiketler"
                      className="alan-satir min-w-0 flex-1 text-right sm:text-left"
                      placeholder="e-ticaret, B2B"
                    />
                  </label>
                </div>
                <div className="pl-4">
                  <label htmlFor="klasor_yolu" className="flex min-h-11 items-center gap-4 py-2 pr-4 hairline-t">
                    <span className="w-28 flex-none text-[15px]">Proje klasörü</span>
                    <input
                      id="klasor_yolu"
                      name="klasor_yolu"
                      className="alan-satir min-w-0 flex-1 text-right font-mono text-[13px] sm:text-left"
                      placeholder="İsteğe bağlı"
                      spellCheck={false}
                    />
                  </label>
                </div>
              </div>
              <p className="mt-1.5 px-4 text-[13px] text-label-secondary">
                Etiketleri virgülle ayır. Proje klasörü verilirse Claude orada çalışırken bu fikri günceller.
              </p>
            </section>

            <div className="flex items-center gap-3 px-1">
              <AgentSimgesi agent="kontrol" boyut={30} />
              <p className="text-[13px] leading-snug text-label-secondary">
                Kaydettiğinde Kontrol agent'ı pazar araştırmasını iş sırasına ekler.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 bg-surface px-4 py-3.5 hairline-t sm:px-6">
            <DugmeBaglanti href="/fikirler" tur="gri">
              Vazgeç
            </DugmeBaglanti>
            <GonderDugmesi tur="dolu" bekleyenMetin="Ekleniyor">
              Fikri Ekle
            </GonderDugmesi>
          </div>
        </form>
      </div>
    </>
  );
}
