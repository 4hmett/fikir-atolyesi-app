"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { bekleyenIsleriYap, claudeyaGorevVer, claudeyiDurdur } from "@/app/actions/claude";
import type { FormDurumu } from "@/app/actions/auth";
import { Dugme } from "@/components/apple/Dugme";
import { Cark, Rozet } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { SimgeKaro } from "@/components/apple/Simgeler";
import { GrupBasligi } from "@/components/apple/Liste";
import type { RenkAd } from "@/components/apple/renk";

export type PanelGorevi = {
  id: number;
  tur: "isler" | "serbest" | "fikir" | "proje";
  komut: string;
  tetikleyen: string;
  durum: "calisiyor" | "tamam" | "hata" | "durduruldu";
  zaman: string;
  sonuc: string | null;
  hata: string | null;
  /** Konuşmadaki toplam mesaj (ilk görev + yanıtlar). */
  mesajSayisi: number;
};

const DURUM: Record<PanelGorevi["durum"], { ad: string; renk: RenkAd }> = {
  calisiyor: { ad: "Çalışıyor", renk: "blue" },
  tamam: { ad: "Tamamlandı", renk: "green" },
  hata: { ad: "Hata", renk: "red" },
  durduruldu: { ad: "Durduruldu", renk: "gray" },
};

/** Yalnızca hatayı gösterir; başarı zaten kartın "çalışıyor" durumundan görünür. */
function Mesaj({ d }: { d: FormDurumu }) {
  if (!d?.hata) return null;
  return (
    <p role="status" className="text-[13px] text-ink-red">
      {d.hata}
    </p>
  );
}

/** Önizleme için Markdown başlık/tablo/liste işaretlerini ve bağlantı adreslerini sadeleştirir. */
function onizleme(metin: string) {
  return metin
    .split("\n")
    .filter((s) => !/^\s*\|?\s*:?-{2,}/.test(s)) // tablo ayırıcı satırları
    .map((s) =>
      s
        .replace(/^\s*#{1,6}\s+/, "")
        .replace(/^\s*[-*•]\s+/, "• ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s*\|\s*/g, " · ")
        .replace(/^ · | · $/g, ""),
    )
    .join("\n");
}

/** Claude yanıtlarındaki **kalın** işaretlerini kalın yazıya çevirir. */
function Metin({ metin }: { metin: string }) {
  return (
    <>
      {metin.split(/\*\*(.+?)\*\*/g).map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-label">
            {p}
          </strong>
        ) : (
          p
        ),
      )}
    </>
  );
}

/** Claude çalışırken o an ne yaptığını 2,5 sn'de bir sorar; bitince sayfayı yeniler. */
export function CanliDurum({ ilkEtkinlik }: { ilkEtkinlik: string | null }) {
  const router = useRouter();
  const [etkinlik, setEtkinlik] = useState(ilkEtkinlik);
  useEffect(() => {
    let bitti = false;
    const t = setInterval(async () => {
      try {
        const r = await fetch("/api/claude", { cache: "no-store" });
        if (r.status === 401) {
          bitti = true;
          clearInterval(t);
          router.replace("/giris");
          return;
        }
        if (!r.ok) return;
        const v = (await r.json()) as { calisiyor: boolean; etkinlik: string | null };
        if (bitti) return;
        if (!v.calisiyor) {
          bitti = true;
          clearInterval(t);
          router.refresh();
        } else setEtkinlik(v.etkinlik);
      } catch {
        // bir sonraki turda yeniden denenir
      }
    }, 2500);
    return () => {
      bitti = true;
      clearInterval(t);
    };
  }, [router]);

  return (
    <div className="flex items-center gap-2.5 rounded-[10px] bg-blue/10 px-3 py-2.5">
      <Cark boyut={16} className="flex-none text-ink-blue" />
      <p className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink-blue">{etkinlik || "Çalışıyor"}…</p>
    </div>
  );
}

/**
 * Claude'u panelden yönetme kartı: bekleyen işleri yaptır, serbest görev ver, durdur.
 * Claude Code bu bilgisayarda aboneliğinle çalışır; ücretli API kullanılmaz.
 */
export function ClaudeKarti({
  acikIs,
  calisan,
  kompakt = false,
}: {
  acikIs: number;
  calisan: { etkinlik: string | null; komut: string; konusmaId: number } | null;
  kompakt?: boolean;
}) {
  const router = useRouter();
  const [isD, isEylem, isBekliyor] = useActionState(bekleyenIsleriYap, undefined);
  const [gD, gEylem, gBekliyor] = useActionState(claudeyaGorevVer, undefined);
  const [durduruluyor, setDurduruluyor] = useState(false);

  // Başlatınca sayfa yeniden çizilsin; yeni görevde doğrudan konuşma sayfasına geçilir.
  useEffect(() => {
    if (gD?.tamam && gD.degerler?.id) router.push(`/isler/claude/${gD.degerler.id}`);
    else if (isD?.tamam || gD?.tamam) router.refresh();
  }, [isD, gD, router]);

  return (
    <div className="min-w-0 rounded-[12px] bg-surface p-5 shadow-kart">
      <div className="flex items-center gap-3">
        <SimgeKaro ikon="pirilti" renk="indigo" boyut={36} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold">Claude</h2>
          <p className="text-[13px] text-label-secondary">
            {calisan ? "Şu an çalışıyor" : acikIs ? `${acikIs} iş bekliyor` : "Hazır"}
          </p>
        </div>
        <Rozet renk="green" nokta>
          Ücretsiz
        </Rozet>
      </div>

      {calisan ? (
        <div className="mt-4 flex flex-col gap-3">
          <p className="line-clamp-2 text-[13px] text-label-secondary">“{calisan.komut}”</p>
          <CanliDurum ilkEtkinlik={calisan.etkinlik} />
          <Link
            href={`/isler/claude/${calisan.konusmaId}`}
            className="flex items-center justify-center gap-1 text-[14px] text-blue hover:underline"
          >
            Konuşmayı aç
            <Ikon ad="sag" boyut={13} kalinlik={2.2} />
          </Link>
          <Dugme
            tur="tehlike"
            genis
            disabled={durduruluyor}
            onClick={async () => {
              if (!window.confirm("Claude'un çalışması durdurulsun mu?")) return;
              setDurduruluyor(true);
              await claudeyiDurdur(new FormData());
              setDurduruluyor(false);
              router.refresh();
            }}
          >
            {durduruluyor ? <Cark boyut={15} /> : <Ikon ad="carpi" boyut={15} kalinlik={2.2} />}
            Durdur
          </Dugme>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <form action={isEylem} className="flex flex-col gap-2">
            <Dugme type="submit" tur="dolu" genis disabled={isBekliyor || !acikIs}>
              {isBekliyor ? <Cark boyut={15} /> : <Ikon ad="oynat" boyut={15} kalinlik={2} />}
              {acikIs ? `Bekleyen işleri yap (${acikIs})` : "Bekleyen iş yok"}
            </Dugme>
            <Mesaj d={isD} />
          </form>

          {!kompakt && (
            <form action={gEylem} className="flex flex-col gap-2" key={gD?.tamam ? "gonderildi" : "form"}>
              <label htmlFor="claude-komut" className="text-[13px] font-medium text-label-secondary">
                Claude'a görev ver
              </label>
              <textarea
                id="claude-komut"
                name="komut"
                rows={3}
                maxLength={2000}
                defaultValue={gD?.hata ? (gD.degerler?.komut ?? "") : ""}
                placeholder="Örn. “Kahve dükkanı fikrine 3 yeni adım öner” ya da “Tüm fikirlerin durumunu özetle”"
                className="w-full resize-y rounded-[10px] bg-fill px-3 py-2.5 text-[14px] leading-snug text-label outline-none placeholder:text-label-tertiary focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
              />
              <div className="flex items-center justify-between gap-3">
                <Mesaj d={gD} />
                <Dugme type="submit" tur="tonlu" className="ml-auto" disabled={gBekliyor}>
                  {gBekliyor ? <Cark boyut={15} /> : <Ikon ad="sag" boyut={15} kalinlik={2.2} />}
                  Gönder
                </Dugme>
              </div>
            </form>
          )}
        </div>
      )}

      {!kompakt && (
        <p className="mt-4 text-[12px] leading-relaxed text-label-tertiary">
          Claude bu bilgisayarda Claude aboneliğinle çalışır; ek ücret yoktur, kullanım hakkından düşer. Yalnızca bu
          sistemin verilerini okuyup yazabilir ve web'de arama yapabilir.
        </p>
      )}
    </div>
  );
}

/** Araç çubuğu için küçük "İşleri yap" düğmesi (Genel Bakış). */
export function IsleriYapDugmesi({ acikIs }: { acikIs: number }) {
  const router = useRouter();
  const [d, eylem, bekliyor] = useActionState(bekleyenIsleriYap, undefined);
  useEffect(() => {
    if (d?.tamam) router.refresh();
    else if (d?.hata) window.alert(d.hata);
  }, [d, router]);
  return (
    <form action={eylem}>
      <Dugme type="submit" tur="tonlu" boyut="kucuk" disabled={bekliyor} title="Claude bekleyen işleri yapsın">
        {bekliyor ? <Cark boyut={13} /> : <Ikon ad="oynat" boyut={14} kalinlik={2} />}
        <span className="hidden sm:inline">İşleri yap</span>
        <span className="tnum">({acikIs})</span>
      </Dugme>
    </form>
  );
}

/** Son Claude çalışmaları listesi. */
export function ClaudeGecmisi({ gorevler }: { gorevler: PanelGorevi[] }) {
  if (!gorevler.length) return null;
  return (
    <section>
      <GrupBasligi>Claude çalışmaları</GrupBasligi>
      <ul className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
        {gorevler.map((g, n) => (
          <li key={g.id} className={n ? "hairline-t" : ""}>
            <Link
              href={`/isler/claude/${g.id}`}
              className="flex items-start gap-3.5 px-4 py-3 outline-none transition-colors hover:bg-fill/50 focus-visible:bg-fill/50"
            >
              <span className="flex-none pt-0.5">
                <SimgeKaro
                  ikon={g.tur === "isler" ? "liste" : "pirilti"}
                  renk={g.tur === "isler" ? "blue" : "indigo"}
                  boyut={30}
                />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start gap-3">
                  <p className="line-clamp-2 min-w-0 flex-1 text-[15px] font-medium break-words">
                    {g.tur === "isler" ? "Bekleyen işler" : g.komut}
                  </p>
                  <Rozet renk={DURUM[g.durum].renk} nokta>
                    {DURUM[g.durum].ad}
                  </Rozet>
                </div>
                {(g.hata || g.sonuc) && (
                  <p
                    className={`line-clamp-4 whitespace-pre-line text-[13px] leading-snug ${g.hata ? "text-ink-red" : "text-label-secondary"}`}
                  >
                    <Metin metin={onizleme(g.hata ?? g.sonuc ?? "")} />
                  </p>
                )}
                <p className="flex items-center gap-1 text-[12px] text-label-tertiary">
                  <span className="min-w-0 flex-1">
                    {g.tetikleyen === "otomatik" ? "Otomatik" : "Sen başlattın"} · {g.zaman}
                  </span>
                  <span className="flex flex-none items-center gap-0.5 text-[13px] text-blue">
                    {g.mesajSayisi > 1 ? `${g.mesajSayisi - 1} yanıt · Konuşmayı aç` : "Aç ve yanıtla"}
                    <Ikon ad="sag" boyut={13} kalinlik={2.2} />
                  </span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
