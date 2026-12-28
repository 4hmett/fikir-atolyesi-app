"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { adDegistir, sifreDegistir, type FormDurumu } from "@/app/actions/auth";
import { Dugme } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { SimgeKaro } from "@/components/apple/Simgeler";

export function SonucMesaji({ d }: { d: FormDurumu }) {
  if (d?.hata)
    return (
      <p className="flex items-center gap-1.5 text-[13px] text-ink-red" role="alert">
        <Ikon ad="uyari" boyut={15} kalinlik={1.8} />
        {d.hata}
      </p>
    );
  if (d?.tamam)
    return (
      <p className="flex items-center gap-1.5 text-[13px] text-ink-green" role="status">
        <Ikon ad="onay" boyut={15} kalinlik={2.2} />
        {d.tamam}
      </p>
    );
  return null;
}

function SatirGirdi({
  id,
  etiket,
  ilk,
  ...p
}: { id: string; etiket: string; ilk?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} className="flex items-center pl-4">
      <span className={`flex min-h-11 flex-1 items-center gap-3 pr-4 ${ilk ? "" : "hairline-t"}`}>
        <span className="w-36 flex-none text-[15px]">{etiket}</span>
        <input id={id} name={id} className="alan-satir min-w-0 flex-1 text-right sm:text-left" {...p} />
      </span>
    </label>
  );
}

export function AdFormu({ ad }: { ad: string }) {
  const [d, eylem, bekliyor] = useActionState(adDegistir, undefined);
  const router = useRouter();
  // Ad kenar çubuğunda da görünür; kaydedilince sayfayı yenile.
  useEffect(() => {
    if (d?.tamam) router.refresh();
  }, [d, router]);
  return (
    <form action={eylem}>
      <div className="flex items-center gap-3 pl-4">
        <SimgeKaro ikon="kisi" renk="gray" />
        <div className="flex min-h-11 flex-1 items-center gap-3 pr-3">
          <label htmlFor="ad" className="w-[108px] flex-none text-[15px]">
            Görünen ad
          </label>
          <input id="ad" name="ad" defaultValue={ad} required className="alan-satir min-w-0 flex-1" autoComplete="name" />
          <Dugme type="submit" tur="tonlu" boyut="kucuk" disabled={bekliyor}>
            {bekliyor ? <Cark boyut={13} /> : "Kaydet"}
          </Dugme>
        </div>
      </div>
      {(d?.hata || d?.tamam) && (
        <div className="px-4 pb-2.5 pl-[61px]">
          <SonucMesaji d={d} />
        </div>
      )}
    </form>
  );
}

export function SifreFormu() {
  const [d, eylem, bekliyor] = useActionState(sifreDegistir, undefined);
  return (
    <form action={eylem}>
      <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
        <SatirGirdi id="mevcut" etiket="Mevcut şifre" ilk type="password" required autoComplete="current-password" placeholder="Gerekli" />
        <SatirGirdi id="yeni" etiket="Yeni şifre" type="password" required minLength={8} autoComplete="new-password" placeholder="En az 8 karakter" />
        <SatirGirdi id="yeni_tekrar" etiket="Yeni şifre (tekrar)" type="password" required autoComplete="new-password" placeholder="Doğrula" />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 px-4">
        <SonucMesaji d={d} />
        <Dugme type="submit" tur="gri" boyut="kucuk" disabled={bekliyor} className="ml-auto">
          {bekliyor ? <Cark boyut={13} /> : <Ikon ad="kilit" boyut={14} kalinlik={1.9} />}
          Şifreyi değiştir
        </Dugme>
      </div>
    </form>
  );
}
