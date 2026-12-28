import { gecmisiGetir, type GecmisKaydi } from "@/lib/fikirler";
import { kaynakAd } from "@/lib/durumlar";
import { Sayfa } from "@/components/apple/Sayfa";
import { Kart, BosDurum } from "@/components/apple/Yuzeyler";
import { AgentSimgesi } from "@/components/apple/Simgeler";
import { Ikon } from "@/components/apple/Ikon";
import { gunEtiketi, saatEtiketi, sqlTarih } from "@/components/apple/zaman";
import { FikirSekmeleri, FikirUstBilgi, fikirBasligi, fikirYukle } from "../ortak";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return fikirBasligi(params, "Geçmiş");
}

const AGENTLAR = new Set(["kontrol", "pazar", "sistem", "frontend", "backend"]);

function KaynakSimgesi({ kaynak }: { kaynak: string }) {
  if (AGENTLAR.has(kaynak)) return <AgentSimgesi agent={kaynak} boyut={28} />;
  if (kaynak === "claude") return <AgentSimgesi agent="kontrol" boyut={28} />;
  return (
    <span
      className="grid size-7 flex-none place-items-center rounded-full text-white"
      style={{ backgroundImage: "linear-gradient(180deg,#A1A1A6,#6E6E73)" }}
      aria-hidden="true"
    >
      <Ikon ad="kisi" boyut={16} kalinlik={1.9} />
    </span>
  );
}

export default async function FikirGecmis({ params }: Props) {
  const { f } = await fikirYukle(params);
  const kayitlar = gecmisiGetir(f.id, 300);

  // Günlere göre grupla (kayıtlar yeniden eskiye gelir)
  const gunler: { etiket: string; kayitlar: (GecmisKaydi & { saat: string })[] }[] = [];
  for (const g of kayitlar) {
    const d = sqlTarih(g.zaman);
    const etiket = gunEtiketi(d);
    const son = gunler[gunler.length - 1];
    const kayit = { ...g, saat: saatEtiketi(d) };
    if (son && son.etiket === etiket) son.kayitlar.push(kayit);
    else gunler.push({ etiket, kayitlar: [kayit] });
  }

  return (
    <Sayfa
      baslik={f.baslik}
      geri={{ href: "/fikirler", etiket: "Fikirler" }}
      ustBilgi={<FikirUstBilgi f={f} />}
      altBaslik={`${kayitlar.length} kayıt · senin ve agent'ların yaptığı her değişiklik`}
      ust={<FikirSekmeleri id={f.id} aktif="gecmis" />}
    >
      {kayitlar.length === 0 ? (
        <Kart>
          <BosDurum ikon="saat" baslik="Geçmiş boş" aciklama="Bu fikirde yapılan değişiklikler burada görünür." />
        </Kart>
      ) : (
        <div className="flex max-w-[760px] flex-col gap-7">
          {gunler.map((gun) => (
            <section key={gun.etiket}>
              <h2 className="mb-2 px-1 text-[15px] font-semibold tracking-[-0.01em] first-letter:uppercase">{gun.etiket}</h2>
              <ol className="relative overflow-hidden rounded-[12px] bg-surface shadow-kart">
                {gun.kayitlar.map((g, i) => (
                  <li key={g.id} className="relative flex gap-3 pl-4">
                    {/* Zaman çizgisi */}
                    <span
                      aria-hidden="true"
                      className="absolute left-[29.5px] w-px bg-separator"
                      style={{ top: i === 0 ? 22 : 0, bottom: i === gun.kayitlar.length - 1 ? "calc(100% - 22px)" : 0 }}
                    />
                    <span className="relative z-10 pt-2.5">
                      <KaynakSimgesi kaynak={g.kaynak} />
                    </span>
                    <div className={`flex min-w-0 flex-1 items-start gap-3 py-3 pr-4 ${i ? "hairline-t" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] leading-snug">{g.mesaj}</p>
                        <p className="mt-0.5 text-[12px] text-label-secondary">{kaynakAd(g.kaynak)}</p>
                      </div>
                      <time className="tnum flex-none pt-0.5 text-[12px] text-label-tertiary" dateTime={sqlTarih(g.zaman).toISOString()}>
                        {g.saat}
                      </time>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </Sayfa>
  );
}
