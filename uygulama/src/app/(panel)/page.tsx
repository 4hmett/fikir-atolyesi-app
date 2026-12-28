import Link from "next/link";
import { girisGerekli } from "@/lib/auth";
import { DURUMLAR, kaynakAd } from "@/lib/durumlar";
import { fikirleriGetir, ilerleme, sonGecmis } from "@/lib/fikirler";
import {
  agentOzetleri,
  arastirmalariGetir,
  bekleyenOneriSayisi,
  calisanVarMi,
  isleriGetir,
  onerileriGetir,
} from "@/lib/zeka";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { Widget, BosDurum } from "@/components/apple/Yuzeyler";
import { DugmeBaglanti } from "@/components/apple/Dugme";
import { Halka, Nokta, Cark, riskRengi, DurumRozeti, IlerlemeCubugu } from "@/components/apple/Gostergeler";
import { AgentSimgesi, SimgeKaro, agentGorunum } from "@/components/apple/Simgeler";
import { CalismaIzleyici } from "@/components/apple/CalismaIzleyici";
import { durumRengi, renkVar, type RenkAd } from "@/components/apple/renk";
import { bugununTarihi, sqlTarih } from "@/components/apple/zaman";
import { Ikon } from "@/components/apple/Ikon";
import { IS_TURU } from "@/components/IsOgeleri";
import { IsleriYapDugmesi } from "@/components/ClaudePaneli";

export const metadata = { title: "Genel Bakış" };

const HALKA_RENKLERI: RenkAd[] = ["blue", "teal", "indigo"];

export default async function GenelBakis() {
  const k = await girisGerekli();
  const fikirler = fikirleriGetir(k.id);
  const hareketler = sonGecmis(k.id, 5);
  const bekleyenSayi = bekleyenOneriSayisi(k.id);
  const sonOneri = onerileriGetir(k.id, "bekliyor")[0] ?? null;
  const sonArastirma = arastirmalariGetir(k.id)[0] ?? null;
  const agentlar = agentOzetleri(k.id);
  const calisiyor = calisanVarMi(k.id);
  const acikIsler = isleriGetir(k.id, "acik");

  const aktifler = fikirler.filter((f) => f.durum === "aktif").sort((a, b) => ilerleme(b) - ilerleme(a));
  const ortalama = aktifler.length ? Math.round(aktifler.reduce((t, f) => t + ilerleme(f), 0) / aktifler.length) : 0;
  const ikiHafta = Date.now() - 14 * 864e5;
  const ilgiBekleyen = fikirler.filter(
    (f) =>
      f.durum === "bekle" ||
      ((f.durum === "aktif" || f.durum === "deger") && sqlTarih(f.guncelleme).getTime() < ikiHafta),
  );
  const dagilim = DURUMLAR.map((d) => ({ ...d, n: fikirler.filter((f) => f.durum === d.id).length }));

  const eylemler = (
    <>
      <CalismaIzleyici aktif={calisiyor} />
      {!calisiyor && acikIsler.length > 0 && <IsleriYapDugmesi acikIs={acikIsler.length} />}
      <DugmeBaglanti href="/fikirler/yeni" tur="dolu" boyut="kucuk" ikon="arti">
        <span className="hidden sm:inline">Yeni Fikir</span>
      </DugmeBaglanti>
    </>
  );

  return (
    <Sayfa
      baslik="Genel Bakış"
      ustBilgi={
        <span className="text-[13px] font-semibold tracking-[0.02em] text-label-secondary uppercase">
          {bugununTarihi()}
        </span>
      }
      altBaslik={`Merhaba ${k.ad}. Fikirlerin ve projelerin tek bakışta.`}
      eylemler={eylemler}
    >
      {fikirler.length === 0 ? (
        <div className="rounded-[20px] bg-surface shadow-widget">
          <BosDurum
            ikon="ampul"
            baslik="Henüz fikir yok"
            aciklama="Aklına gelen ilk iş fikrini ekle. Durumunu, adımlarını ve pazarını buradan takip edeceksin."
            eylem={
              <DugmeBaglanti href="/fikirler/yeni" tur="tonlu" ikon="arti">
                İlk fikrini ekle
              </DugmeBaglanti>
            }
          />
        </div>
      ) : (
        <div className="grid grid-flow-dense auto-rows-[172px] grid-cols-2 gap-4 md:grid-cols-4">
          {/* Büyük: devam eden projeler */}
          <Widget boyut="buyuk" baslik="Devam Eden Projeler" ikon="hedef" renk="blue" href="/fikirler?durum=aktif">
            {aktifler.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <Halka deger={0} boyut={96} renk="blue" />
                <p className="mt-3 text-[15px] font-medium">Aktif proje yok</p>
                <p className="mt-0.5 max-w-[240px] text-[13px] text-label-secondary">
                  Bir fikri “Devam ediyor” durumuna aldığında burada görünür.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col">
                <div className="flex items-center gap-5">
                  <span className="relative grid size-[128px] flex-none place-items-center">
                    {aktifler.slice(0, 3).map((f, i) => (
                      <span key={f.id} className="absolute">
                        <Halka
                          deger={ilerleme(f)}
                          renk={HALKA_RENKLERI[i]}
                          boyut={128 - i * 30}
                          kalinlik={12}
                          etiket={`${f.baslik}: %${ilerleme(f)}`}
                        />
                      </span>
                    ))}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-label-secondary">Ortalama ilerleme</p>
                    <p className="tnum text-[34px] leading-none font-bold tracking-[-0.02em]">%{ortalama}</p>
                    <p className="mt-1 text-[13px] text-label-secondary">{aktifler.length} aktif proje</p>
                  </div>
                </div>
                <ul className="mt-auto flex flex-col gap-3 pt-4">
                  {aktifler.slice(0, 3).map((f, i) => (
                    <li key={f.id}>
                      <span className="flex items-center gap-2.5 text-[15px]">
                        <Nokta renk={HALKA_RENKLERI[i]} boyut={9} />
                        <span className="min-w-0 flex-1 truncate font-medium">{f.baslik}</span>
                        <span className="tnum text-[13px] font-medium text-label-secondary">%{ilerleme(f)}</span>
                      </span>
                      <IlerlemeCubugu deger={ilerleme(f)} renk={HALKA_RENKLERI[i]} className="mt-1.5 ml-[19px]" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Widget>

          {/* Küçük: fikir sayısı */}
          <Widget baslik="Fikirler" ikon="ampul" renk="yellow" href="/fikirler">
            <p className="tnum mt-auto text-[44px] leading-none font-bold tracking-[-0.03em]">{fikirler.length}</p>
            <p className="mt-1.5 text-[13px] text-label-secondary">
              {dagilim.find((d) => d.id === "deger")?.n ?? 0} değerlendiriliyor
            </p>
          </Widget>

          {/* Küçük: bekleyen öneriler */}
          <Widget baslik="Öneriler" ikon="gelenKutusu" renk="orange" href="/oneriler">
            <p className="tnum mt-auto text-[44px] leading-none font-bold tracking-[-0.03em]">{bekleyenSayi}</p>
            <p className="mt-1.5 text-[13px] text-label-secondary">
              {bekleyenSayi ? "onayını bekliyor" : "Bekleyen öneri yok"}
            </p>
          </Widget>

          {/* Orta: durum dağılımı */}
          <Widget boyut="orta" baslik="Durum Dağılımı" ikon="izgara" renk="indigo" href="/fikirler">
            <div
              className="mt-1 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-fill"
              role="img"
              aria-label={dagilim.map((d) => `${d.ad}: ${d.n}`).join(", ")}
            >
              {dagilim
                .filter((d) => d.n > 0)
                .map((d) => (
                  <span key={d.id} style={{ flexGrow: d.n, backgroundColor: renkVar(durumRengi(d.id)) }} />
                ))}
            </div>
            <ul className="mt-auto grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {dagilim.map((d) => (
                <li key={d.id} className="flex items-center gap-2 text-[13px]">
                  <Nokta renk={durumRengi(d.id)} />
                  <span className="min-w-0 flex-1 truncate text-label-secondary">{d.ad}</span>
                  <span className="tnum font-semibold">{d.n}</span>
                </li>
              ))}
            </ul>
          </Widget>

          {/* Orta: son pazar araştırması */}
          <Widget
            boyut="orta"
            baslik="Son Pazar Araştırması"
            ikon="grafik"
            renk="teal"
            href={sonArastirma ? `/pazar/${sonArastirma.id}` : "/pazar"}
          >
            {sonArastirma ? (
              <div className="flex flex-1 items-center gap-4">
                {sonArastirma.durum === "calisiyor" || sonArastirma.durum === "bekliyor" ? (
                  <span className="grid size-[76px] flex-none place-items-center rounded-full bg-fill text-label-secondary">
                    <Cark boyut={26} />
                  </span>
                ) : (
                  <Halka
                    deger={sonArastirma.risk_puani ?? 0}
                    renk={riskRengi(sonArastirma.risk_puani)}
                    boyut={76}
                    kalinlik={9}
                    etiket={`Risk puanı ${sonArastirma.risk_puani ?? "yok"}`}
                  >
                    <span className="flex flex-col items-center leading-none">
                      <span className="tnum text-[20px] font-bold">{sonArastirma.risk_puani ?? "–"}</span>
                      <span className="mt-0.5 text-[10px] text-label-secondary">risk</span>
                    </span>
                  </Halka>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{sonArastirma.fikir_baslik}</p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-label-secondary">
                    {sonArastirma.durum === "calisiyor" || sonArastirma.durum === "bekliyor"
                      ? "Araştırma sürüyor…"
                      : sonArastirma.durum === "hata"
                        ? "Araştırma tamamlanamadı."
                        : (sonArastirma.ozet ??
                          `${sonArastirma.rakipler.length} rakip, ${sonArastirma.pazar_yerleri.length} pazar yeri incelendi.`)}
                  </p>
                  <p className="mt-1 text-[12px] text-label-tertiary">{goreceZaman(sonArastirma.baslangic)}</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center">
                <p className="text-[15px] font-medium">Henüz araştırma yok</p>
                <p className="mt-0.5 text-[13px] text-label-secondary">
                  Bir fikrin Pazar sekmesinden araştırmayı başlatabilirsin.
                </p>
              </div>
            )}
          </Widget>

          {/* Orta: agent'lar */}
          <Widget boyut="orta" baslik="Agent'lar" ikon="islemci" renk="purple" href="/agentlar">
            <ul className="mt-auto grid grid-cols-5 gap-2">
              {agentlar.map((a) => {
                const g = agentGorunum(a.agent);
                return (
                  <li key={a.agent} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                    <span className="relative">
                      <AgentSimgesi agent={a.agent} boyut={44} />
                      {a.calisiyor && (
                        <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-surface text-blue shadow-kart">
                          <Cark boyut={12} />
                        </span>
                      )}
                    </span>
                    <span className="w-full truncate text-[11px] leading-tight text-label-secondary">
                      {g.ad.split(" ")[0]}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Widget>

          {/* Büyük: son hareketler */}
          <Widget boyut="buyuk" baslik="Son Hareketler" ikon="saat" renk="gray">
            {hareketler.length === 0 ? (
              <p className="m-auto text-[13px] text-label-secondary">Henüz hareket yok.</p>
            ) : (
              <ol className="-mx-1 flex min-h-0 flex-1 flex-col overflow-hidden">
                {hareketler.map((h, i) => (
                  <li key={h.id}>
                    <Link
                      href={`/fikirler/${h.fikir_id}/gecmis`}
                      className="group flex items-center gap-3 rounded-[10px] px-1 outline-none transition-colors hover:bg-fill/50 focus-visible:bg-fill"
                    >
                      {h.kaynak === "sen" ? (
                        <SimgeKaro ikon="kisi" renk="gray" boyut={28} />
                      ) : (
                        <AgentSimgesi agent={h.kaynak} boyut={28} />
                      )}
                      <span className={`min-w-0 flex-1 py-2.5 ${i ? "hairline-t" : ""}`}>
                        <span className="block truncate text-[14px] leading-snug text-label">{h.mesaj}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-label-secondary">
                          <span className="min-w-0 truncate font-medium group-hover:text-blue">{h.baslik}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tnum flex-none">{goreceZaman(h.zaman)}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Widget>

          {/* Orta: ilgi bekleyenler */}
          <Widget boyut="orta" baslik="İlgi Bekleyenler" ikon="uyari" renk="orange">
            {ilgiBekleyen.length === 0 ? (
              <div className="flex flex-1 items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-green/15 text-green">
                  <Ikon ad="onay" boyut={20} kalinlik={2.2} />
                </span>
                <div>
                  <p className="text-[15px] font-medium">Her şey güncel</p>
                  <p className="text-[13px] text-label-secondary">Beklemede ya da 2 haftadır dokunulmamış fikir yok.</p>
                </div>
              </div>
            ) : (
              <ul className="flex flex-1 flex-col">
                {ilgiBekleyen.slice(0, 3).map((f, i) => (
                  <li key={f.id} className={i ? "hairline-t" : ""}>
                    <Link href={`/fikirler/${f.id}`} className="group flex items-center gap-3 py-2 outline-none">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium group-hover:text-blue">{f.baslik}</span>
                        <span className="block text-[12px] text-label-secondary">
                          Son değişiklik {goreceZaman(f.guncelleme)}
                        </span>
                      </span>
                      <DurumRozeti durum={f.durum} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Widget>

          {/* Orta: en yeni öneri */}
          <Widget boyut="orta" baslik="Yeni Öneri" ikon="pirilti" renk="indigo" href="/oneriler">
            {sonOneri ? (
              <div className="flex flex-1 gap-3">
                <AgentSimgesi agent={sonOneri.agent} boyut={36} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[15px] font-semibold">{sonOneri.baslik}</p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-label-secondary">{sonOneri.metin}</p>
                  <p className="mt-1 truncate text-[12px] text-label-tertiary">
                    {sonOneri.fikir_baslik ?? "Sistem"} · {goreceZaman(sonOneri.olusturma)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center">
                <p className="text-[15px] font-medium">Gelen kutusu boş</p>
                <p className="mt-0.5 text-[13px] text-label-secondary">Agent'lar öneri ürettiğinde burada görünür.</p>
              </div>
            )}
          </Widget>

          {/* Orta: iş sırası */}
          <Widget boyut="genis" baslik="İş Sırası" ikon="liste" renk="blue" href="/isler">
            <div className="flex flex-1 items-center gap-6">
              <div className="flex-none">
                <p className="tnum text-[44px] leading-none font-bold tracking-[-0.03em]">{acikIsler.length}</p>
                <p className="mt-1.5 text-[13px] text-label-secondary">açık iş</p>
              </div>
              {acikIsler.length === 0 ? (
                <p className="min-w-0 flex-1 text-[13px] leading-snug text-label-secondary">
                  Sırada iş yok. Araştırma ya da öneri istediğinde Claude'un yapması için buraya eklenir.
                </p>
              ) : (
                <ul className="grid min-w-0 flex-1 gap-x-6 md:grid-cols-2">
                  {acikIsler.slice(0, 4).map((i, n) => (
                    <li
                      key={i.id}
                      className={`flex items-center gap-2 py-1.5 ${n ? "hairline-t" : ""} ${n === 1 ? "md:border-t-0" : ""}`}
                    >
                      <AgentSimgesi agent={i.agent} boyut={22} />
                      <span className="min-w-0 flex-1 truncate text-[13px]">
                        {IS_TURU[i.tur]?.ad ?? i.tur}
                        {i.fikir_baslik && <span className="text-label-secondary"> · {i.fikir_baslik}</span>}
                      </span>
                      <span className="tnum flex-none text-[12px] text-label-tertiary">{goreceZaman(i.olusturma)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Widget>
        </div>
      )}
    </Sayfa>
  );
}
