import Link from "next/link";
import { notFound } from "next/navigation";
import { girisGerekli } from "@/lib/auth";
import { agentBul } from "@/lib/agent-tanimlari";
import { agentCalisiyorMu, agentCalismalari, agentOzetleri, calisanVarMi, isleriGetir } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { sistemOnerisiIste } from "@/app/actions/zeka";
import { Sayfa } from "@/components/apple/Sayfa";
import { AgentSimgesi, SimgeKaro } from "@/components/apple/Simgeler";
import { Grup, Satir } from "@/components/apple/Liste";
import { Kart, BosDurum } from "@/components/apple/Yuzeyler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { SiraDugmesi } from "@/components/SiraDugmesi";
import { IsListesi, acikMi } from "@/components/IsOgeleri";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { AgentDurumRozeti, CalismaDurumSimgesi } from "@/components/AgentDurumu";
import { sure, uzunTarih } from "@/components/apple/zaman";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const a = agentBul((await params).id);
  return { title: a ? `${a.ad} agent'ı` : "Agent" };
}

export default async function AgentDetay({ params }: Props) {
  const k = await girisGerekli();
  const a = agentBul((await params).id);
  if (!a) notFound();
  const ozet = agentOzetleri(k.id).find((o) => o.agent === a.id) ?? null;
  const calismalar = agentCalismalari(k.id, a.id, 50);
  const isler = a.calismaYeri === "sistem" ? isleriGetir(k.id).filter((i) => i.agent === a.id) : [];
  const acikIsler = isler.filter(acikMi);
  const gosterilenIsler = [...acikIsler, ...isler.filter((i) => !acikMi(i)).slice(0, 10)];
  const acikSistemIsi = a.id === "sistem" ? (acikIsler.find((i) => i.tur === "sistem_onerisi") ?? null) : null;
  const calisiyor = calisanVarMi(k.id);
  const buAgentCalisiyor = agentCalisiyorMu(k.id, a.id);

  return (
    <Sayfa
      baslik={a.ad}
      geri={{ href: "/agentlar", etiket: "Agent'lar" }}
      eylemler={<CalismaIzleyici aktif={calisiyor} />}
    >
      {/* Geniş ekranda App Store ürün sayfası gibi: solda yapışkan kimlik kartı, sağda ayrıntılar */}
      <div className="grid items-start gap-8 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* Kimlik kartı */}
        <Kart className="flex flex-col items-center px-6 pt-8 pb-6 text-center lg:sticky lg:top-[76px]">
          <AgentSimgesi agent={a.id} boyut={88} />
          <p className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{a.rol}</p>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-label-secondary">{a.aciklama}</p>
          <div className="mt-4">
            <AgentDurumRozeti calisiyor={!!ozet?.calisiyor} son={ozet?.son ?? null} />
          </div>
          {a.id === "sistem" && (
            <div className="mt-5 flex flex-col items-center gap-3">
              <SiraDugmesi
                eylem={sistemOnerisiIste}
                acikIs={acikSistemIsi}
                disabled={buAgentCalisiyor}
                tur="dolu"
                boyut="orta"
                className="justify-center"
              >
                Sistem için öneri iste
              </SiraDugmesi>
            </div>
          )}
          {a.id === "pazar" && (
            <DugmeBaglanti href="/pazar" tur="tonlu" className="mt-5">
              Pazar araştırmalarını gör
            </DugmeBaglanti>
          )}
        </Kart>

        <div className="flex min-w-0 flex-col gap-8">
          <Grup
            baslik="Bilgiler"
            alt={
              a.calismaYeri === "sistem"
                ? "Bu agent'ın işleri Claude boştaysa hemen, aboneliğinle yapılır; meşgulse sırada bekler."
                : undefined
            }
          >
            <Satir
              sol={<SimgeKaro ikon={a.calismaYeri === "sistem" ? "pirilti" : "pencere"} renk="orange" />}
              baslik="Çalıştığı yer"
              deger={a.calismaYeri === "sistem" ? "Claude oturumu" : "Claude Code"}
              href={a.calismaYeri === "sistem" ? "/ayarlar#claude" : undefined}
            />
            {a.calismaYeri === "sistem" && (
              <Satir
                sol={<SimgeKaro ikon="liste" renk="indigo" />}
                baslik="Açık iş"
                deger={acikIsler.length}
                href="/isler"
              />
            )}
            <Satir
              sol={<SimgeKaro ikon="saat" renk="gray" />}
              baslik="Toplam çalışma"
              deger={ozet?.toplam ?? calismalar.length}
            />
            <Satir
              sol={<SimgeKaro ikon="takvim" renk="teal" />}
              baslik="Son çalışma"
              deger={ozet?.son ? goreceZaman(ozet.son.baslangic) : "Hiç"}
            />
          </Grup>

          {a.calismaYeri === "sistem" && (
            <section>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h2 className="text-[22px] font-semibold tracking-[-0.017em]">İşler</h2>
                <DugmeBaglanti href="/isler" tur="duz" boyut="kucuk">
                  Tüm iş sırası
                </DugmeBaglanti>
              </div>
              {gosterilenIsler.length === 0 ? (
                <Kart>
                  <BosDurum
                    kucuk
                    ikon="liste"
                    baslik="Bu agent için iş yok"
                    aciklama="Sıraya eklenen işler burada görünür."
                  />
                </Kart>
              ) : (
                <IsListesi isler={gosterilenIsler} />
              )}
            </section>
          )}

          <section>
            <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.017em]">Çalışma geçmişi</h2>
            {calismalar.length === 0 ? (
              <Kart>
                <BosDurum
                  kucuk
                  ikon="saat"
                  baslik="Henüz çalışmadı"
                  aciklama={
                    a.calismaYeri === "gelistirme"
                      ? "Bu agent Claude Code içinde sistemi geliştirirken kullanılır; çalışmaları burada kayıt altına alınır."
                      : "Agent bir iş yaptığında burada görünür."
                  }
                />
              </Kart>
            ) : (
              <ol className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                {calismalar.map((c, i) => {
                  const s = sure(c.baslangic, c.bitis);
                  return (
                    <li key={c.id} className="flex gap-3 pl-4">
                      <span className="pt-3">
                        <CalismaDurumSimgesi durum={c.durum} />
                      </span>
                      <div className={`min-w-0 flex-1 py-3 pr-4 ${i ? "hairline-t" : ""}`}>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate text-[15px] font-medium">
                            {c.fikir_id && c.fikir_baslik ? (
                              <Link href={`/fikirler/${c.fikir_id}`} className="hover:text-blue">
                                {c.fikir_baslik}
                              </Link>
                            ) : (
                              "Sistem"
                            )}
                          </p>
                          <time
                            className="tnum flex-none text-[12px] text-label-tertiary"
                            title={uzunTarih(c.baslangic)}
                          >
                            {goreceZaman(c.baslangic)}
                          </time>
                        </div>
                        <p
                          className={`mt-0.5 text-[13px] leading-snug ${c.durum === "hata" ? "text-ink-red" : "text-label-secondary"}`}
                        >
                          {c.durum === "hata"
                            ? (c.hata ?? "Hata oluştu.")
                            : c.durum === "calisiyor"
                              ? "Çalışıyor…"
                              : (c.ozet ?? "Tamamlandı.")}
                        </p>
                        {s && <p className="mt-1 text-[12px] text-label-tertiary">{s} sürdü</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </Sayfa>
  );
}
