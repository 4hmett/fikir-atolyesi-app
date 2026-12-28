import { girisGerekli } from "@/lib/auth";
import { ayarGetir, fikirleriGetir } from "@/lib/fikirler";
import { AGENTLER } from "@/lib/agent-tanimlari";
import { acikIsSayisi, bekleyenOneriSayisi, mcpDurumu } from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { cikisYap } from "@/app/actions/auth";
import { Sayfa } from "@/components/apple/Sayfa";
import { Grup, GrupBasligi, Satir } from "@/components/apple/Liste";
import { AgentSimgesi, SimgeKaro, UygulamaSimgesi } from "@/components/apple/Simgeler";
import { Rozet } from "@/components/apple/Gostergeler";
import { CLAUDE_KOMUTU } from "@/components/IsOgeleri";
import { claudeYolu, ucretKilidi } from "@/lib/claude-gorev";
import { ClaudeAyarFormu } from "./ClaudeAyarFormu";
import { Ikon, type IkonAd } from "@/components/apple/Ikon";
import type { RenkAd } from "@/components/apple/renk";
import { AdFormu, SifreFormu } from "./HesapFormlari";
import { SiklikFormu } from "./SiklikFormu";
import { OturumSuresiFormu } from "./OturumSuresiFormu";
import { OTURUM_SURELERI, hareketsizlikSuresiDk } from "@/lib/oturum";
import { YEDEK_SAYISI, yedekleriListele } from "@/lib/yedek";
import { simdiYedekle } from "@/app/actions/yedek";
import { EylemFormu, GonderDugmesi } from "@/components/apple/EylemFormu";

export const metadata = { title: "Ayarlar" };

const BOLUMLER: { id: string; ad: string; ikon: IkonAd; renk: RenkAd }[] = [
  { id: "hesap", ad: "Hesap", ikon: "kisi", renk: "gray" },
  { id: "claude", ad: "Claude Bağlantısı", ikon: "pirilti", renk: "indigo" },
  { id: "pazar", ad: "Pazar Araştırması", ikon: "grafik", renk: "teal" },
  { id: "hakkinda", ad: "Hakkında", ikon: "bilgi", renk: "blue" },
];

function BolumBasligi({ id, baslik, ikon }: { id: string; baslik: string; ikon: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="mb-3 flex scroll-mt-24 items-center gap-2.5 px-1 text-[22px] font-semibold tracking-[-0.017em]"
    >
      {ikon}
      {baslik}
    </h2>
  );
}

export default async function Ayarlar() {
  const k = await girisGerekli();
  const siklik = ayarGetir(k.id, "arastirma_sikligi", "gunluk");
  const saat = ayarGetir(k.id, "arastirma_saati", "09:00");
  const fikirSayisi = fikirleriGetir(k.id).length;
  const yedekler = yedekleriListele();
  const sonErisim = mcpDurumu(k.id).sonErisim;
  const acikIs = acikIsSayisi(k.id);
  const bekleyen = bekleyenOneriSayisi(k.id);
  const sistemAgentlari = AGENTLER.filter((a) => a.calismaYeri === "sistem");
  const claudeOtomatik = ayarGetir(k.id, "claude_otomatik", "0") === "1";
  const claudeModeli = ayarGetir(k.id, "claude_modeli", "sonnet");
  const claudeBulundu = claudeYolu() !== null;
  const claudeKilit = ucretKilidi(k.id);
  const otomatikNeden = ayarGetir(k.id, "claude_otomatik_neden", "") || null;

  return (
    <Sayfa baslik="Ayarlar">
      <div className="2xl:grid 2xl:grid-cols-[248px_minmax(0,760px)] 2xl:items-start 2xl:gap-12">
        {/* Geniş ekranda macOS Sistem Ayarları gibi bölüm dizini (yapışkan) */}
        <nav aria-label="Ayar bölümleri" className="hidden 2xl:sticky 2xl:top-[76px] 2xl:block">
          <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
            {BOLUMLER.map((b) => (
              <Satir key={b.id} href={`#${b.id}`} sol={<SimgeKaro ikon={b.ikon} renk={b.renk} />} baslik={b.ad} />
            ))}
          </div>
        </nav>
        <div className="max-w-[760px]">
          {/* Profil kartı */}
          <div className="mb-10 flex items-center gap-4 rounded-[12px] bg-surface p-4 shadow-kart">
            <span
              className="grid size-16 flex-none place-items-center rounded-full text-[26px] font-semibold text-white"
              style={{ backgroundImage: "linear-gradient(180deg,#A1A1A6,#6E6E73)" }}
              aria-hidden="true"
            >
              {k.ad.slice(0, 1).toLocaleUpperCase("tr")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[20px] font-semibold tracking-[-0.015em]">{k.ad}</p>
              <p className="truncate text-[13px] text-label-secondary">
                @{k.kullanici_adi} · bu bilgisayarda yerel hesap
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-12">
            {/* HESAP */}
            <section aria-labelledby="hesap">
              <BolumBasligi id="hesap" baslik="Hesap" ikon={<SimgeKaro ikon="kisi" renk="gray" boyut={28} />} />
              <div className="flex flex-col gap-8">
                <Grup baslik="Profil">
                  <AdFormu key={k.ad} ad={k.ad} />
                </Grup>
                <div>
                  <GrupBasligi as="h3">Şifre</GrupBasligi>
                  <SifreFormu />
                </div>
                <Grup
                  baslik="Güvenlik"
                  alt="Bu süre boyunca panelde hiçbir işlem yapmazsan ve arka planda çalışan bir iş (Claude, araştırma) yoksa oturumun kapanır. Kapanmadan 1 dakika önce uyarı çıkar."
                >
                  <OturumSuresiFormu sure={hareketsizlikSuresiDk(k.id)} secenekler={[...OTURUM_SURELERI]} />
                </Grup>
                <Grup
                  baslik="Yedekler"
                  alt={`Veritabanı her gün otomatik yedeklenir; son ${YEDEK_SAYISI} günün yedeği uygulama klasöründe veri/yedek içinde tutulur.`}
                >
                  <Satir
                    sol={<SimgeKaro ikon="klasor" renk={yedekler.length ? "green" : "gray"} />}
                    baslik="Son yedek"
                    alt={yedekler.length ? `${yedekler.length} yedek · ${(yedekler[0].boyut / 1024 / 1024).toFixed(1)} MB` : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[15px] text-label-secondary">
                        {yedekler.length ? yedekler[0].tarih.split("-").reverse().join(".") : "Henüz yok"}
                      </span>
                      <EylemFormu eylem={simdiYedekle}>
                        <GonderDugmesi tur="tonlu" boyut="kucuk" bekleyenMetin="Yedekleniyor">
                          Şimdi yedekle
                        </GonderDugmesi>
                      </EylemFormu>
                    </div>
                  </Satir>
                </Grup>
              </div>
            </section>

            {/* CLAUDE BAĞLANTISI */}
            <section aria-labelledby="claude">
              <BolumBasligi
                id="claude"
                baslik="Claude Bağlantısı"
                ikon={<SimgeKaro ikon="pirilti" renk="indigo" boyut={28} />}
              />
              <div className="flex flex-col gap-8">
                <Grup>
                  <Satir
                    sol={<SimgeKaro ikon="fiyat" renk="green" />}
                    baslik="Ücret"
                    alt={<span className="sm:hidden">Claude aboneliğinle çalışır</span>}
                  >
                    <Rozet renk="green" nokta>
                      Ücretsiz<span className="hidden sm:inline"> — Claude aboneliğinle çalışır</span>
                    </Rozet>
                  </Satir>
                  <Satir
                    sol={<SimgeKaro ikon="kilit" renk="gray" />}
                    baslik="Ücretli API"
                    deger="Yok — sistemden kaldırıldı"
                  />
                  <Satir
                    sol={<SimgeKaro ikon="ag" renk={sonErisim ? "green" : "gray"} />}
                    baslik="MCP bağlantısı"
                    deger={sonErisim ? `Bağlı · son erişim ${goreceZaman(sonErisim)}` : "Henüz bağlanmadı"}
                  />
                </Grup>

                <ClaudeAyarFormu
                  key={`${claudeOtomatik}-${claudeModeli}`}
                  otomatik={claudeOtomatik}
                  model={claudeModeli}
                  bulundu={claudeBulundu}
                  kilit={claudeKilit}
                  otomatikNeden={claudeOtomatik ? null : otomatikNeden}
                />

                <Grup
                  baslik="Nasıl çalışır"
                  alt={`Bir agent işi istediğinde Claude boştaysa hemen başlar; meşgulse iş sırada bekler ve “Çalıştır” ya da “Bekleyen işleri yap” ile başlatılır. İstersen Claude uygulamasında “${CLAUDE_KOMUTU}” diyerek de yaptırabilirsin.`}
                >
                  <Satir
                    sol={<SimgeKaro ikon="liste" renk="blue" />}
                    baslik="İş Sırası"
                    deger={acikIs ? `${acikIs} açık iş` : "Boş"}
                    href="/isler"
                  />
                  <Satir
                    sol={<SimgeKaro ikon="gelenKutusu" renk="orange" />}
                    baslik="Öneriler"
                    deger={bekleyen ? `${bekleyen} bekliyor` : "Yeni öneri yok"}
                    href="/oneriler"
                  />
                </Grup>

                <Grup baslik="Agent'lar" alt="Model seçimi gerekmez; işler senin Claude oturumunda yapılır.">
                  {sistemAgentlari.map((a) => (
                    <Satir
                      key={a.id}
                      sol={<AgentSimgesi agent={a.id} boyut={29} />}
                      baslik={a.ad}
                      alt="Claude oturumunda çalışır"
                      href={`/agentlar/${a.id}`}
                    />
                  ))}
                  <Satir
                    sol={<SimgeKaro ikon="islemci" renk="purple" />}
                    baslik="Tüm agent'lar"
                    alt="Rolleri ve çalışma geçmişleri"
                    href="/agentlar"
                  />
                </Grup>
              </div>
            </section>

            {/* PAZAR ARAŞTIRMASI */}
            <section aria-labelledby="pazar">
              <BolumBasligi
                id="pazar"
                baslik="Pazar Araştırması"
                ikon={<SimgeKaro ikon="grafik" renk="teal" boyut={28} />}
              />
              <SiklikFormu siklik={siklik} saat={saat} />
            </section>

            {/* HAKKINDA */}
            <section aria-labelledby="hakkinda">
              <BolumBasligi id="hakkinda" baslik="Hakkında" ikon={<SimgeKaro ikon="bilgi" renk="blue" boyut={28} />} />
              <div className="mb-6 flex flex-col items-center text-center">
                <UygulamaSimgesi boyut={64} />
                <p className="mt-3 text-[17px] font-semibold">Fikir Atölyesi</p>
                <p className="text-[13px] text-label-secondary">İş fikirleri ve proje takibi</p>
              </div>
              <Grup>
                <Satir baslik="Sürüm" deger="0.2" />
                <Satir baslik="Çalışma ortamı" deger="Bu bilgisayar" />
                <Satir baslik="Kayıtlı fikir" deger={fikirSayisi} />
                <Satir baslik="Agent sayısı" deger={AGENTLER.length} href="/agentlar" />
                <Satir baslik="Claude bağlantısı" deger={sonErisim ? "Bağlı" : "Henüz bağlanmadı"} />
              </Grup>
            </section>

            {/* ÇIKIŞ */}
            <form action={cikisYap}>
              <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
                <button
                  type="submit"
                  className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 text-[15px] text-ink-red outline-none transition-colors hover:bg-fill/50 active:bg-fill-2 focus-visible:bg-fill"
                >
                  <Ikon ad="cikis" boyut={17} kalinlik={1.8} />
                  Çıkış yap
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Sayfa>
  );
}
