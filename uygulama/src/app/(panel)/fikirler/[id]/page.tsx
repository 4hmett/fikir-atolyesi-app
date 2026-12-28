import Link from "next/link";
import { adimlariGetir, ilerleme } from "@/lib/fikirler";
import { ciktilariListele, klasorCoz } from "@/lib/ciktilar";
import { projeKonusmasi } from "@/lib/claude-gorev";
import { goreceZaman } from "@/lib/zaman";
import { GitHubKarti, ProjeKarti } from "@/components/ProjeKartlari";
import { kaynakAd } from "@/lib/durumlar";
import { calisanVarMi, fikirArastirmalari, fikirdeAcikIs, fikirdeCalisanVar, fikirOnerileri } from "@/lib/zeka";
import { adimDurumu, adimEkle, adimSil } from "@/app/actions/fikir";
import { fikirOnerisiIste } from "@/app/actions/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, Not, BosDurum } from "@/components/apple/Yuzeyler";
import { Halka, Rozet, riskRengi, Cark } from "@/components/apple/Gostergeler";
import { GonderDugmesi } from "@/components/apple/EylemFormu";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { Ikon } from "@/components/apple/Ikon";
import { SimgeKaro, agentGorunum } from "@/components/apple/Simgeler";
import { durumRengi } from "@/components/apple/renk";
import { OneriKarti } from "@/components/OneriKarti";
import { Grup, GrupBasligi, Satir } from "@/components/apple/Liste";
import { SiraDugmesi } from "@/components/SiraDugmesi";
import { DurumFormu, IlerlemeFormu } from "./Formlar";
import { FikirSekmeleri, FikirUstBilgi, fikirAltBaslik, fikirBasligi, fikirYukle } from "./ortak";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params);
}

function KartBasligi({ baslik, sag }: { baslik: string; sag?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-4 pt-3 pb-2">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{baslik}</h2>
      {sag}
    </div>
  );
}

export default async function FikirGenel({ params }: Props) {
  const { k, f } = await fikirYukle(params);
  const adimlar = adimlariGetir(f.id);
  const yuzde = ilerleme(f);
  const renk = durumRengi(f.durum);
  const oneriler = fikirOnerileri(k.id, f.id);
  const bekleyenOneriler = oneriler.filter((o) => o.durum === "bekliyor");
  const sonArastirma = fikirArastirmalari(k.id, f.id)[0] ?? null;
  const acikOneriIsi = fikirdeAcikIs(k.id, f.id, "fikir_onerisi");
  const acikArastirmaIsi = fikirdeAcikIs(k.id, f.id, "arastirma");
  const calisiyor = calisanVarMi(k.id);
  // Düğme yalnızca bu fikir için bir iş sürerken pasifleşir.
  const buFikirdeCalisan = fikirdeCalisanVar(k.id, f.id);
  const ciktiKlasoru = klasorCoz(f.klasor_yolu);
  const ciktilar = ciktiKlasoru ? ciktilariListele(ciktiKlasoru).dosyalar : [];
  const ciktiSayisi = (t: string) => ciktilar.filter((c) => c.tur === t).length;
  const sonResimler = ciktilar.filter((c) => c.tur === "resim").slice(0, 4);

  return (
    <Sayfa
      baslik={f.baslik}
      geri={{ href: "/fikirler", etiket: "Fikirler" }}
      ustBilgi={<FikirUstBilgi f={f} />}
      altBaslik={fikirAltBaslik(f)}
      eylemler={<CalismaIzleyici aktif={calisiyor} />}
      ust={<FikirSekmeleri id={f.id} aktif="genel" />}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Sol sütun */}
        <div className="flex min-w-0 flex-col gap-6">
          {f.durum === "iptal" && (
            <Not ikon="uyari" renk="red" baslik="Bu fikir iptal edildi">
              {f.iptal_nedeni || "Neden belirtilmedi."}
            </Not>
          )}

          <Kart className="px-5 py-4">
            <h2 className="text-[13px] font-semibold tracking-[0.02em] text-label-secondary uppercase">Özet</h2>
            {f.aciklama ? (
              <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line">{f.aciklama}</p>
            ) : (
              <p className="mt-2 text-[15px] text-label-secondary">
                Henüz açıklama yok.{" "}
                <Link href={`/fikirler/${f.id}/ayarlar`} className="text-blue hover:underline">
                  Açıklama ekle
                </Link>
              </p>
            )}
            {f.klasor_yolu && (
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-label-secondary">
                <Ikon ad="klasor" boyut={15} />
                <span className="truncate font-mono text-[12px]">{f.klasor_yolu}</span>
              </p>
            )}
          </Kart>

          {/* Yapılacaklar — Hatırlatıcılar tarzı */}
          <Kart className="overflow-hidden">
            <KartBasligi
              baslik="Yapılacaklar"
              sag={
                <span className="tnum text-[13px] text-label-secondary">
                  {f.adim_biten}/{f.adim_toplam} tamamlandı
                </span>
              }
            />
            {adimlar.length > 0 ? (
              <ul>
                {adimlar.map((a) => (
                  <li key={a.id} className="group flex items-center gap-3 pl-4">
                    <form action={adimDurumu} className="flex">
                      <input type="hidden" name="fikir_id" value={f.id} />
                      <input type="hidden" name="adim_id" value={a.id} />
                      <button
                        type="submit"
                        aria-label={a.bitti ? `“${a.metin}” adımını yeniden aç` : `“${a.metin}” adımını tamamla`}
                        className={`grid size-[22px] cursor-pointer place-items-center rounded-full outline-none transition-[background-color,border-color,transform] duration-150 active:scale-90 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] ${
                          a.bitti ? "bg-blue text-white" : "border-[1.5px] border-label-tertiary hover:border-blue"
                        }`}
                      >
                        {a.bitti ? <Ikon ad="onay" boyut={14} kalinlik={2.8} /> : null}
                      </button>
                    </form>
                    <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2 pr-2 hairline-t">
                      <span className={`min-w-0 flex-1 text-[15px] ${a.bitti ? "text-label-tertiary" : ""}`}>
                        {a.metin}
                      </span>
                      {a.kaynak !== "sen" && (
                        <Rozet renk={agentGorunum(a.kaynak).renk}>
                          <Ikon ad="pirilti" boyut={11} kalinlik={2} />
                          {kaynakAd(a.kaynak)}
                        </Rozet>
                      )}
                      <form action={adimSil}>
                        <input type="hidden" name="fikir_id" value={f.id} />
                        <input type="hidden" name="adim_id" value={a.id} />
                        <button
                          type="submit"
                          aria-label={`“${a.metin}” adımını kaldır`}
                          title="Kaldır"
                          className="grid size-7 cursor-pointer place-items-center rounded-full text-label-tertiary opacity-0 outline-none transition-[opacity,color,background-color] duration-150 group-hover:opacity-100 hover:bg-red/10 hover:text-red focus-visible:opacity-100 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] max-lg:opacity-100"
                        >
                          <Ikon ad="carpi" boyut={14} kalinlik={2} />
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-1 text-[13px] text-label-secondary">
                Henüz adım yok. İlerleme yüzdesi tamamlanan adımlardan hesaplanır.
              </p>
            )}
            <form action={adimEkle} className="flex items-center gap-3 pl-4">
              <input type="hidden" name="fikir_id" value={f.id} />
              <span className="grid size-[22px] flex-none place-items-center rounded-full bg-blue/12 text-blue">
                <Ikon ad="arti" boyut={14} kalinlik={2.4} />
              </span>
              <div
                className={`flex min-h-12 flex-1 items-center gap-2 py-2 pr-3 ${adimlar.length ? "hairline-t" : ""}`}
              >
                <label htmlFor="yeni-adim" className="sr-only">
                  Yeni adım
                </label>
                <input
                  id="yeni-adim"
                  name="metin"
                  required
                  className="alan-satir min-w-0 flex-1"
                  placeholder="Yeni adım ekle"
                  autoComplete="off"
                />
                <GonderDugmesi tur="tonlu" boyut="kucuk">
                  Ekle
                </GonderDugmesi>
              </div>
            </form>
          </Kart>

          {/* Agent önerileri */}
          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.017em]">Öneriler</h2>
                <p className="mt-0.5 text-[13px] text-label-secondary">
                  {bekleyenOneriler.length
                    ? `${bekleyenOneriler.length} öneri onayını bekliyor`
                    : "Kontrol agent'ı sıradaki adımlar ve kararlar için öneri üretir."}
                </p>
              </div>
              <SiraDugmesi
                eylem={fikirOnerisiIste}
                alanlar={{ fikir_id: f.id }}
                acikIs={acikOneriIsi}
                disabled={buFikirdeCalisan}
              >
                Öneri iste
              </SiraDugmesi>
            </div>
            {bekleyenOneriler.length > 0 ? (
              <div className="flex flex-col gap-3">
                {bekleyenOneriler.map((o) => (
                  <OneriKarti key={o.id} o={o} fikriGoster={false} />
                ))}
              </div>
            ) : (
              <Kart>
                <BosDurum
                  kucuk
                  ikon="gelenKutusu"
                  baslik="Bekleyen öneri yok"
                  aciklama={
                    oneriler.length
                      ? `${oneriler.length} öneri daha önce yanıtlandı.`
                      : "Öneri istediğinde Claude çalışmaya başlar; bitince öneriler burada görünür."
                  }
                />
              </Kart>
            )}
          </section>
        </div>

        {/* Sağ sütun */}
        <aside className="flex flex-col gap-6">
          <Kart className="flex flex-col items-center px-5 pt-6 pb-5">
            <Halka deger={yuzde} renk={renk} boyut={136} kalinlik={14} etiket={`İlerleme %${yuzde}`}>
              <span className="flex flex-col items-center leading-none">
                <span className="tnum text-[30px] font-bold tracking-[-0.02em]">%{yuzde}</span>
                <span className="mt-1 text-[12px] text-label-secondary">ilerleme</span>
              </span>
            </Halka>
            <p className="mt-3 mb-4 text-center text-[13px] text-label-secondary">
              {f.ilerleme_manuel != null
                ? "Elle ayarlandı"
                : f.adim_toplam
                  ? `${f.adim_biten}/${f.adim_toplam} adımdan hesaplanıyor`
                  : "Adım eklendikçe hesaplanır"}
            </p>
            <div className="w-full">
              <IlerlemeFormu
                key={`${yuzde}-${f.guncelleme}`}
                fikirId={f.id}
                deger={yuzde}
                manuel={f.ilerleme_manuel != null}
              />
            </div>
          </Kart>

          <ProjeKarti
            fikirId={f.id}
            konusmaId={projeKonusmasi(k.id, f.id)?.id ?? null}
            asama={f.proje_asama}
            klasor={ciktiKlasoru}
            claudeMesgul={calisiyor}
          />

          <GitHubKarti
            fikirId={f.id}
            repo={f.github_repo}
            sonGonderim={f.github_gonderim ? goreceZaman(f.github_gonderim) : null}
            klasorVar={!!ciktiKlasoru}
          />

          <section>
            <GrupBasligi>Durum</GrupBasligi>
            <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              <DurumFormu
                key={`${f.durum}-${f.guncelleme}`}
                fikirId={f.id}
                durum={f.durum}
                iptalNedeni={f.iptal_nedeni ?? ""}
              />
            </div>
          </section>

          <Link
            href={`/fikirler/${f.id}/pazar`}
            className="flex items-center gap-3.5 rounded-[12px] bg-surface p-4 shadow-kart outline-none transition-transform duration-150 active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
          >
            {sonArastirma && (sonArastirma.durum === "calisiyor" || sonArastirma.durum === "bekliyor") ? (
              <span className="grid size-12 place-items-center rounded-full bg-fill text-label-secondary">
                <Cark boyut={20} />
              </span>
            ) : (
              <Halka
                deger={sonArastirma?.risk_puani ?? 0}
                renk={riskRengi(sonArastirma?.risk_puani)}
                boyut={48}
                kalinlik={6}
              >
                <span className="tnum text-[13px] font-bold">{sonArastirma?.risk_puani ?? "–"}</span>
              </Halka>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Pazar</span>
              <span className="block truncate text-[13px] text-label-secondary">
                {acikArastirmaIsi
                  ? "Araştırma iş sırasında"
                  : !sonArastirma
                    ? "Henüz araştırılmadı"
                    : sonArastirma.durum === "tamam"
                      ? `Risk puanı ${sonArastirma.risk_puani ?? "–"} · ${sonArastirma.rakipler.length} rakip`
                      : sonArastirma.durum === "hata"
                        ? "Son araştırma başarısız"
                        : "Araştırılıyor…"}
              </span>
            </span>
            <Ikon ad="sag" boyut={14} kalinlik={2.2} className="text-label-tertiary" />
          </Link>

          {f.klasor_yolu && (
            <Link
              href={`/fikirler/${f.id}/ciktilar`}
              className="block rounded-[12px] bg-surface p-4 shadow-kart outline-none transition-transform duration-150 active:scale-[0.985] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
            >
              <span className="flex items-center gap-3.5">
                <SimgeKaro ikon="izgara" renk="purple" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">Çıktılar</span>
                  <span className="block truncate text-[13px] text-label-secondary">
                    {!ciktiKlasoru
                      ? "Klasör bulunamadı"
                      : ciktilar.length
                        ? [
                            ciktiSayisi("video") && `${ciktiSayisi("video")} video`,
                            ciktiSayisi("resim") && `${ciktiSayisi("resim")} fotoğraf`,
                            ciktiSayisi("onizleme") && `${ciktiSayisi("onizleme")} önizleme`,
                            ciktiSayisi("belge") && `${ciktiSayisi("belge")} metin`,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : "Henüz çıktı yok"}
                  </span>
                </span>
                <Ikon ad="sag" boyut={14} kalinlik={2.2} className="text-label-tertiary" />
              </span>
              {sonResimler.length > 0 && (
                <span className="mt-3 grid grid-cols-4 gap-1.5">
                  {sonResimler.map((c) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={c.yol}
                      src={`/api/fikirler/${f.id}/dosya?yol=${encodeURIComponent(c.yol)}`}
                      alt=""
                      loading="lazy"
                      className="aspect-square w-full rounded-[8px] bg-fill object-cover"
                    />
                  ))}
                </span>
              )}
            </Link>
          )}

          <Grup baslik="Fikir" alt="Başlık, açıklama, proje klasörü, iptal ve silme Fikir Ayarları’nda.">
            <Satir
              sol={<SimgeKaro ikon="kalem" renk="blue" />}
              baslik="Bilgileri düzenle"
              href={`/fikirler/${f.id}/ayarlar`}
            />
            <Satir sol={<SimgeKaro ikon="saat" renk="gray" />} baslik="Geçmiş" href={`/fikirler/${f.id}/gecmis`} />
            <Satir
              sol={<SimgeKaro ikon="cop" renk="red" />}
              baslik="Fikri sil"
              tehlike
              href={`/fikirler/${f.id}/ayarlar#sil`}
            />
          </Grup>

        </aside>
      </div>
    </Sayfa>
  );
}
