import { redirect } from "next/navigation";
import { aktifKullanici, kullaniciVarMi } from "@/lib/auth";
import { UygulamaSimgesi } from "@/components/apple/Simgeler";
import { Ikon } from "@/components/apple/Ikon";
import GirisFormu from "./GirisFormu";

export const metadata = { title: "Giriş" };

export default async function GirisSayfasi({ searchParams }: { searchParams: Promise<{ neden?: string }> }) {
  if (await aktifKullanici()) redirect("/");
  const { neden } = await searchParams;
  const ilkKurulum = !kullaniciVarMi();

  return (
    <div className="relative grid min-h-ekran place-items-center overflow-hidden px-4 py-12">
      {/* Masaüstü uygulamasında pencereyi taşımak için görünmez başlık şeridi (tarayıcıda gizli) */}
      <div aria-hidden="true" className="masaustu-serit" />
      {/* Sakin, masaüstü duvar kâğıdı benzeri arka plan */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 size-[720px] -translate-x-1/2 rounded-full bg-blue/10 blur-[120px]" />
        <div className="absolute -bottom-48 -left-24 size-[520px] rounded-full bg-teal/10 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[380px] animate-belir">
        <div className="mb-8 flex flex-col items-center text-center">
          <UygulamaSimgesi boyut={96} />
          <h1 className="mt-6 text-[28px] leading-tight font-bold tracking-[-0.022em]">
            {ilkKurulum ? "Fikir Atölyesi’ne hoş geldin" : "Fikir Atölyesi"}
          </h1>
          <p className="mt-1.5 text-[15px] text-label-secondary">
            {ilkKurulum ? "İlk kez açılıyor. Kendi hesabını oluştur." : "Devam etmek için giriş yap."}
          </p>
        </div>
        {neden === "hareketsiz" && !ilkKurulum && (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 rounded-[14px] bg-orange/12 px-4 py-3 text-left text-[13px] leading-snug"
          >
            <span className="mt-px text-orange">
              <Ikon ad="kilit" boyut={18} kalinlik={1.8} />
            </span>
            <span>
              <span className="block font-semibold text-label">Oturumun kapatıldı</span>
              <span className="text-label-secondary">
                Bir süre hiçbir işlem yapılmadığı için güvenliğin amacıyla çıkış yapıldı. Devam etmek için tekrar giriş yap.
              </span>
            </span>
          </div>
        )}
        <div className="rounded-[20px] border-[length:var(--hair)] border-white/40 bg-surface/70 p-5 shadow-sheet backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10">
          <GirisFormu ilkKurulum={ilkKurulum} />
        </div>
        <p className="mt-6 text-center text-[12px] text-label-tertiary">Bu bilgisayarda yerel olarak çalışır.</p>
      </div>
    </div>
  );
}
