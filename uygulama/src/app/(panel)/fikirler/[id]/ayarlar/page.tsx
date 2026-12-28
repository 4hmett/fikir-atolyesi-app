import { durumDegistir, fikirBilgileriniGuncelle } from "@/app/actions/fikir";
import { Sayfa } from "@/components/apple/Sayfa";
import { EylemFormu, GonderDugmesi, KayitDurumu } from "@/components/apple/EylemFormu";
import { Ikon } from "@/components/apple/Ikon";
import { GrupBasligi } from "@/components/apple/Liste";
import { SimgeKaro } from "@/components/apple/Simgeler";
import { SilmeFormu } from "../Formlar";
import { FikirSekmeleri, FikirUstBilgi, fikirBasligi, fikirYukle } from "../ortak";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params, "Fikir Ayarları");
}

function GrupAlt({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 px-4 text-[13px] leading-snug text-label-secondary">{children}</p>;
}

function SatirEtiketli({
  id,
  etiket,
  ilk,
  children,
}: {
  id: string;
  etiket: string;
  ilk?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pl-4">
      <div
        className={`flex flex-col gap-1 py-2.5 pr-4 sm:flex-row sm:items-center sm:gap-4 ${ilk ? "" : "hairline-t"}`}
      >
        <label htmlFor={id} className="flex-none text-[15px] sm:w-32">
          {etiket}
        </label>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

export default async function FikirAyarlari({ params }: Props) {
  const { f } = await fikirYukle(params);
  const iptal = f.durum === "iptal";

  return (
    <Sayfa
      baslik={f.baslik}
      geri={{ href: "/fikirler", etiket: "Fikirler" }}
      ustBilgi={<FikirUstBilgi f={f} />}
      altBaslik="Bu fikrin bilgileri, proje klasörü, iptal ve silme. Uygulama ayarları kenar çubuğundaki Ayarlar’dadır."
      ust={<FikirSekmeleri id={f.id} aktif="ayarlar" />}
    >
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        {/* Bilgiler + klasör */}
        <EylemFormu eylem={fikirBilgileriniGuncelle} alanlar={{ fikir_id: f.id }} className="flex flex-col gap-8">
          <section key={`bilgi-${f.guncelleme}`}>
            <GrupBasligi>Bilgiler</GrupBasligi>
            <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              <SatirEtiketli id="baslik" etiket="Başlık" ilk>
                <input
                  id="baslik"
                  name="baslik"
                  defaultValue={f.baslik}
                  required
                  maxLength={160}
                  className="alan-satir"
                />
              </SatirEtiketli>
              <SatirEtiketli id="etiketler" etiket="Etiketler">
                <input
                  id="etiketler"
                  name="etiketler"
                  defaultValue={f.etiketler}
                  className="alan-satir"
                  placeholder="virgülle ayır"
                />
              </SatirEtiketli>
              <div className="pl-4">
                <div className="py-3 pr-4 hairline-t">
                  <label htmlFor="aciklama" className="mb-1 block text-[15px]">
                    Açıklama
                  </label>
                  <textarea
                    id="aciklama"
                    name="aciklama"
                    defaultValue={f.aciklama}
                    rows={6}
                    className="alan-satir resize-y leading-relaxed text-label-secondary focus:text-label"
                    placeholder="Kimin hangi sorununu çözüyor? Nasıl para kazanır?"
                  />
                </div>
              </div>
            </div>
          </section>

          <section key={`klasor-${f.guncelleme}`}>
            <GrupBasligi>Proje klasörü</GrupBasligi>
            <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              <div className="flex items-center gap-3 pl-4">
                <span className="text-blue">
                  <Ikon ad="klasor" boyut={20} kalinlik={1.7} />
                </span>
                <div className="flex min-h-11 flex-1 items-center py-2 pr-4">
                  <label htmlFor="klasor_yolu" className="sr-only">
                    Proje klasörü yolu
                  </label>
                  <input
                    id="klasor_yolu"
                    name="klasor_yolu"
                    defaultValue={f.klasor_yolu ?? ""}
                    className="alan-satir font-mono text-[13px]"
                    placeholder="C:\Users\...\Masaüstü\Proje"
                    spellCheck={false}
                  />
                </div>
              </div>
            </div>
            <GrupAlt>Claude bu klasörde çalışırken bu fikri günceller. İçindeki fotoğraf, video ve önizlemeler Çıktılar sekmesinde görünür. Boş bırakabilirsin.</GrupAlt>
          </section>

          <div className="flex items-center justify-end gap-3">
            <KayitDurumu />
            <GonderDugmesi tur="dolu" bekleyenMetin="Kaydediliyor">
              Değişiklikleri kaydet
            </GonderDugmesi>
          </div>
        </EylemFormu>

        <aside className="flex flex-col gap-8">
          {/* İptal */}
          <section>
            <GrupBasligi>{iptal ? "İptal edildi" : "İptal"}</GrupBasligi>
            <form
              key={`${f.durum}-${f.guncelleme}`}
              action={durumDegistir}
              className="overflow-hidden rounded-[12px] bg-surface shadow-kart"
            >
              <input type="hidden" name="fikir_id" value={f.id} />
              <div className="px-4 py-3">
                <label htmlFor="iptal_nedeni" className="mb-1 block text-[15px]">
                  {iptal ? "İptal nedeni" : "Neden iptal ediyorsun?"}
                </label>
                <textarea
                  id="iptal_nedeni"
                  name="iptal_nedeni"
                  rows={3}
                  defaultValue={f.iptal_nedeni ?? ""}
                  className="alan-satir resize-none text-label-secondary focus:text-label"
                  placeholder="Örn. pazar çok küçük, maliyet çok yüksek"
                  required={!iptal}
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 hairline-t">
                {iptal ? (
                  <>
                    <GonderDugmesi tur="gri" boyut="kucuk" name="durum" value="fikir">
                      Yeniden aç
                    </GonderDugmesi>
                    <GonderDugmesi tur="dolu" boyut="kucuk" name="durum" value="iptal">
                      Nedeni kaydet
                    </GonderDugmesi>
                  </>
                ) : (
                  <GonderDugmesi tur="tehlike" boyut="kucuk" name="durum" value="iptal">
                    Fikri iptal et
                  </GonderDugmesi>
                )}
              </div>
            </form>
            <GrupAlt>
              {iptal
                ? "Yeniden açarsan fikir “Ham fikir” durumuna döner."
                : "İptal edilen fikir silinmez; nedeniyle birlikte arşivde kalır ve listede süzülebilir."}
            </GrupAlt>
          </section>

          {/* Silme — her zaman görünür, onay için başlık yazılır */}
          <section id="sil" className="scroll-mt-24">
            <GrupBasligi>Fikri sil</GrupBasligi>
            <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              <div className="flex min-h-11 items-center gap-3 px-4 py-2.5">
                <SimgeKaro ikon="cop" renk="red" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-ink-red">Fikri kalıcı olarak sil</p>
                  <p className="text-[13px] text-label-secondary">Adımlar, geçmiş ve araştırmalarla birlikte</p>
                </div>
              </div>
              <SilmeFormu fikirId={f.id} baslik={f.baslik} />
            </div>
          </section>
        </aside>
      </div>
    </Sayfa>
  );
}
