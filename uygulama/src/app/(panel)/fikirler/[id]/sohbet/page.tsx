import Link from "next/link";
import { calisanGorev, fikirKonusmalari, konusmaGetir } from "@/lib/claude-gorev";
import { klasorCoz } from "@/lib/ciktilar";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, Not } from "@/components/apple/Yuzeyler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { Rozet } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { SimgeKaro } from "@/components/apple/Simgeler";
import { KonusmaAkisi } from "@/components/KonusmaAkisi";
import { SonaKaydir, YanitKutusu } from "@/components/ClaudeKonusma";
import { ProjeAsamalari } from "@/components/ProjeAsamalari";
import { FikirSekmeleri, FikirUstBilgi, fikirBasligi, fikirYukle } from "../ortak";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string; yeni?: string }>;
};

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params, "Sohbet");
}

const tek = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();

export default async function FikirSohbeti({ params, searchParams }: Props) {
  const { k, f } = await fikirYukle(params);
  const { k: kParam, yeni } = await searchParams;
  const kok = `/fikirler/${f.id}/sohbet`;
  const konusmalar = fikirKonusmalari(k.id, f.id);
  const secili = yeni ? null : (konusmalar.find((c) => c.id === Number(kParam)) ?? (kParam ? null : konusmalar[0] ?? null));
  const mesajlar = secili ? konusmaGetir(k.id, secili.id) : [];
  const calisan = calisanGorev(k.id);
  const buradaCalisiyor = !!calisan && mesajlar.some((m) => m.id === calisan.id);
  const baskaYerdeCalisiyor = !!calisan && !buradaCalisiyor;
  const son = mesajlar[mesajlar.length - 1];
  const klasor = klasorCoz(f.klasor_yolu);

  return (
    <Sayfa
      baslik={f.baslik}
      geri={{ href: "/fikirler", etiket: "Fikirler" }}
      ustBilgi={<FikirUstBilgi f={f} />}
      altBaslik="Bu fikir hakkında Claude ile konuş; yazdıklarını bu fikrin bağlamında düşünür."
      ust={<FikirSekmeleri id={f.id} aktif="sohbet" />}
    >
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        {/* Sohbet listesi */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-[76px]">
          <DugmeBaglanti href={`${kok}?yeni=1`} tur="tonlu" ikon="arti" genis>
            Yeni sohbet
          </DugmeBaglanti>
          {konusmalar.length > 0 && (
            <nav aria-label="Sohbetler" className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
              <ul className="max-h-[50vh] overflow-y-auto lg:max-h-[calc(100dvh-260px)]">
                {konusmalar.map((c, i) => {
                  const aktif = secili?.id === c.id;
                  return (
                    <li key={c.id} className={i ? "hairline-t" : ""}>
                      <Link
                        href={`${kok}?k=${c.id}`}
                        aria-current={aktif ? "page" : undefined}
                        className={`block px-3.5 py-2.5 outline-none transition-colors ${aktif ? "bg-blue/10" : "hover:bg-fill/50"}`}
                      >
                        <span className="flex items-center gap-1.5">
                          {c.tur === "proje" && <Rozet renk="purple">Proje</Rozet>}
                          <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{tek(c.komut)}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-label-secondary">
                          {c.son_durum === "calisiyor" ? "Claude yazıyor…" : `${c.mesaj_sayisi} mesaj · ${goreceZaman(c.son_zaman)}`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </aside>

        {/* Konuşma */}
        <div className="min-w-0">
          {kParam && !secili && !yeni && (
            <Not className="mb-4" ikon="uyari" renk="orange">
              Bu sohbet bulunamadı.
            </Not>
          )}
          {secili ? (
            <>
              {secili.tur === "proje" && (
                <Kart className="mb-5 px-4 py-3.5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold">Proje çalışması</p>
                    {klasor && (
                      <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-label-secondary">
                        <Ikon ad="klasor" boyut={14} />
                        <span className="truncate font-mono">{klasor}</span>
                      </span>
                    )}
                  </div>
                  <ProjeAsamalari asama={f.proje_asama} />
                </Kart>
              )}
              <SonaKaydir anahtar={`${son.id}-${son.durum}`} />
              <KonusmaAkisi mesajlar={mesajlar} calisan={buradaCalisiyor ? calisan : null} />
              <YanitKutusu
                key={secili.id}
                konusmaId={secili.id}
                calisiyor={buradaCalisiyor}
                devamEdilebilir={mesajlar.some((m) => m.oturum_id)}
                yerTutucu={secili.tur === "proje" ? "Yanıtla, onayla ya da değişiklik iste…" : undefined}
              />
            </>
          ) : (
            <>
              <Kart className="flex flex-col items-center px-6 py-10 text-center">
                <SimgeKaro ikon="pirilti" renk="indigo" boyut={52} />
                <p className="mt-4 text-[20px] font-semibold tracking-[-0.01em]">Bu fikir hakkında konuş</p>
                <p className="mt-1.5 max-w-md text-[15px] leading-snug text-label-secondary">
                  Claude fikrin açıklamasını, adımlarını, notlarını ve pazar araştırmasını okuyup soruna bu fikre göre cevap
                  verir. Sen açıkça istemedikçe fikirde değişiklik yapmaz.
                </p>
                <ul className="mt-5 flex max-w-lg flex-col gap-1.5 text-left text-[14px] text-label-secondary">
                  <li>• “Bu fikrin en zayıf yanı ne?”</li>
                  <li>• “İlk ay neye odaklanmalıyım?”</li>
                  <li>• “Rakiplerden nasıl ayrışırım?”</li>
                </ul>
              </Kart>
              {baskaYerdeCalisiyor && (
                <Not className="mt-4" ikon="bilgi" renk="blue">
                  Claude şu an başka bir işte; bitince mesaj gönderebilirsin.
                </Not>
              )}
              <div className="mt-4">
                <YanitKutusu
                  key="yeni"
                  fikirId={f.id}
                  calisiyor={false}
                  devamEdilebilir
                  yerTutucu={`“${f.baslik}” hakkında bir şey sor…`}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </Sayfa>
  );
}
