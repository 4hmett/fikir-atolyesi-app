"use client";

import { useActionState, useState } from "react";
import { DURUMLAR } from "@/lib/durumlar";
import { durumDegistir, fikirSilDurumlu, ilerlemeAyarla } from "@/app/actions/fikir";
import { Dugme } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { GonderDugmesi } from "@/components/apple/EylemFormu";
import { Ikon } from "@/components/apple/Ikon";
import { Nokta } from "@/components/apple/Gostergeler";
import { durumRengi } from "@/components/apple/renk";

/** iOS seçim listesi biçiminde durum seçimi. */
export function DurumFormu({ fikirId, durum, iptalNedeni }: { fikirId: number; durum: string; iptalNedeni: string }) {
  const [secim, setSecim] = useState(durum);
  const degisti = secim !== durum;
  return (
    <form action={durumDegistir}>
      <input type="hidden" name="fikir_id" value={fikirId} />
      <fieldset>
        <legend className="sr-only">Durum</legend>
        {DURUMLAR.map((d, i) => (
          <label
            key={d.id}
            className="group/satir flex cursor-pointer items-center gap-3 pl-4 transition-colors duration-150 hover:bg-fill/50 active:bg-fill-2 has-focus-visible:bg-fill"
          >
            <input
              type="radio"
              name="durum"
              value={d.id}
              checked={secim === d.id}
              onChange={() => setSecim(d.id)}
              className="sr-only"
            />
            <Nokta renk={durumRengi(d.id)} boyut={9} />
            <span className={`flex min-h-11 flex-1 items-center gap-3 pr-4 ${i ? "hairline-t" : ""}`}>
              <span className="flex-1 text-[15px]">{d.ad}</span>
              {secim === d.id && <Ikon ad="onay" boyut={17} kalinlik={2.4} className="text-blue" />}
            </span>
          </label>
        ))}
      </fieldset>

      {secim === "iptal" && (
        <div className="px-4 pt-1 pb-3 hairline-t">
          <label htmlFor="iptal_nedeni" className="etiket mt-2.5">
            Neden iptal ediyorsun?
          </label>
          <textarea
            id="iptal_nedeni"
            name="iptal_nedeni"
            rows={3}
            defaultValue={iptalNedeni}
            className="alan resize-none"
            placeholder="Örn. pazar çok küçük, maliyet çok yüksek"
          />
          <p className="mt-1.5 text-[12px] text-label-secondary">Fikir silinmez; nedeniyle birlikte arşivde kalır.</p>
        </div>
      )}

      {(degisti || secim === "iptal") && (
        <div className="flex justify-end gap-2 px-4 py-3 hairline-t">
          {degisti && (
            <Dugme tur="gri" boyut="kucuk" onClick={() => setSecim(durum)}>
              Vazgeç
            </Dugme>
          )}
          <GonderDugmesi tur={secim === "iptal" && degisti ? "tehlike" : "dolu"} boyut="kucuk">
            {degisti ? (secim === "iptal" ? "İptal et" : "Durumu kaydet") : "Nedeni kaydet"}
          </GonderDugmesi>
        </div>
      )}
    </form>
  );
}

/** İlerlemeyi elle ayarlama (iOS kaydırıcı) ya da adımlardan hesaplatma. */
export function IlerlemeFormu({ fikirId, deger, manuel }: { fikirId: number; deger: number; manuel: boolean }) {
  const [acik, setAcik] = useState(false);
  // Kaydırıcı 1'er adımla ilerler; gösterilen ve kaydedilen değer hep aynıdır.
  const [v, setV] = useState(Math.round(deger));

  if (!acik) {
    return (
      <div className="flex flex-wrap justify-center gap-2">
        <Dugme tur="gri" boyut="kucuk" ikon="kalem" onClick={() => setAcik(true)}>
          Elle ayarla
        </Dugme>
        {manuel && (
          <form action={ilerlemeAyarla}>
            <input type="hidden" name="fikir_id" value={fikirId} />
            <input type="hidden" name="otomatik" value="1" />
            <GonderDugmesi tur="gri" boyut="kucuk" ikon="yenile">
              Adımlardan hesapla
            </GonderDugmesi>
          </form>
        )}
      </div>
    );
  }

  return (
    <form action={ilerlemeAyarla} onSubmit={() => setAcik(false)} className="flex flex-col gap-3">
      <input type="hidden" name="fikir_id" value={fikirId} />
      <div className="flex items-center gap-3">
        <label htmlFor="ilerleme" className="sr-only">
          İlerleme yüzdesi
        </label>
        <input
          id="ilerleme"
          name="ilerleme"
          type="range"
          min={0}
          max={100}
          step={1}
          value={v}
          onChange={(e) => setV(Number(e.target.value))}
          className="kaydirici flex-1"
          style={{ "--dolu": `${v}%` } as React.CSSProperties}
        />
        <span className="tnum w-11 text-right text-[15px] font-semibold">%{v}</span>
      </div>
      <div className="flex justify-end gap-2">
        <Dugme tur="gri" boyut="kucuk" onClick={() => setAcik(false)}>
          Vazgeç
        </Dugme>
        <GonderDugmesi tur="dolu" boyut="kucuk">
          Kaydet
        </GonderDugmesi>
      </div>
    </form>
  );
}

/** Kalıcı silme: başlık birebir yazılana kadar düğme pasif; sunucu hatası altta gösterilir. */
export function SilmeFormu({ fikirId, baslik }: { fikirId: number; baslik: string }) {
  const [d, eylem, bekliyor] = useActionState(fikirSilDurumlu, undefined);
  const [yazi, setYazi] = useState("");
  const eslesti = yazi.trim() === baslik.trim();
  return (
    <form action={eylem} className="flex flex-col gap-3 px-4 pt-3 pb-4 hairline-t">
      <input type="hidden" name="fikir_id" value={fikirId} />
      <p className="text-[13px] leading-snug text-label-secondary">
        Bu işlem geri alınamaz. Adımlar, geçmiş ve araştırmalar da silinir. Vazgeçtiğin fikirleri silmek yerine iptal
        etmen önerilir.
      </p>
      <label htmlFor="onay" className="text-[13px]">
        Onaylamak için başlığı yaz: <b className="font-semibold">{baslik}</b>
      </label>
      <input
        id="onay"
        name="onay"
        required
        className="alan"
        autoComplete="off"
        spellCheck={false}
        value={yazi}
        onChange={(e) => setYazi(e.target.value)}
        aria-invalid={d?.hata ? true : undefined}
        aria-describedby={d?.hata ? "sil-hata" : undefined}
      />
      {d?.hata && (
        <p id="sil-hata" className="flex items-center gap-1.5 text-[13px] text-ink-red" role="alert">
          <Ikon ad="uyari" boyut={15} kalinlik={1.8} />
          {d.hata}
        </p>
      )}
      <div className="flex justify-end">
        <Dugme type="submit" tur="tehlike" disabled={!eslesti || bekliyor}>
          {bekliyor ? <Cark boyut={15} /> : <Ikon ad="cop" boyut={17} kalinlik={1.9} />}
          {bekliyor ? "Siliniyor" : "Kalıcı olarak sil"}
        </Dugme>
      </div>
    </form>
  );
}
