"use client";

import { useActionState } from "react";
import { girisYap, ilkHesabiOlustur } from "@/app/actions/auth";
import { Dugme } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";

function Alan({
  id,
  etiket,
  ...p
}: { id: string; etiket: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} className="group/satir flex items-center pl-4">
      <span className="flex min-h-12 flex-1 items-center gap-3 pr-4 hairline-t group-first/satir:border-t-0">
        <span className="w-[104px] flex-none text-[15px] text-label">{etiket}</span>
        <input id={id} name={id} className="alan-satir min-w-0 flex-1" {...p} />
      </span>
    </label>
  );
}

export default function GirisFormu({ ilkKurulum }: { ilkKurulum: boolean }) {
  const [durum, eylem, bekliyor] = useActionState(ilkKurulum ? ilkHesabiOlustur : girisYap, undefined);
  const degerler: Record<string, string> = (durum?.hata && durum.degerler) || {};

  return (
    <form action={eylem} className="flex flex-col gap-4">
      {/* Hata dönünce React formu sıfırlar; gönderilen değerlerle yeniden kur. */}
      <div key={durum?.hata ? `h-${JSON.stringify(degerler)}` : "ilk"} className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
        {ilkKurulum && (
          <Alan id="ad" etiket="Adın" required autoComplete="name" placeholder="Ad Soyad" defaultValue={degerler.ad} />
        )}
        <Alan
          id="kullanici_adi"
          defaultValue={degerler.kullanici_adi}
          etiket="Kullanıcı adı"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={!ilkKurulum && !degerler.kullanici_adi}
          placeholder="kullanici"
        />
        <Alan
          id="sifre"
          etiket="Şifre"
          autoFocus={!ilkKurulum && !!degerler.kullanici_adi}
          type="password"
          required
          minLength={ilkKurulum ? 8 : undefined}
          autoComplete={ilkKurulum ? "new-password" : "current-password"}
          placeholder={ilkKurulum ? "En az 8 karakter" : "Gerekli"}
        />
        {ilkKurulum && (
          <Alan
            id="sifre_tekrar"
            etiket="Tekrar"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Şifreyi doğrula"
          />
        )}
      </div>

      {durum?.hata && (
        <p className="flex items-center gap-2 px-1 text-[13px] text-ink-red" role="alert">
          <Ikon ad="uyari" boyut={16} kalinlik={1.8} />
          {durum.hata}
        </p>
      )}

      <Dugme type="submit" tur="dolu" boyut="buyuk" genis disabled={bekliyor}>
        {bekliyor ? <Cark boyut={18} /> : ilkKurulum ? "Hesabı oluştur" : "Giriş yap"}
      </Dugme>
    </form>
  );
}
