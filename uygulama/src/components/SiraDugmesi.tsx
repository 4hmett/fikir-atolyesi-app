import type { Is } from "@/lib/zeka";
import { EylemFormu, GonderDugmesi } from "@/components/apple/EylemFormu";
import type { DugmeBoyutu, DugmeTuru } from "@/components/apple/Dugme";
import type { IkonAd } from "@/components/apple/Ikon";
import { IsIptalDugmesi, SiradaRozeti } from "./IsOgeleri";
import { CalistirDugmesi } from "./CalistirDugmesi";

/**
 * Agent işini başlatan düğme: iş sıraya eklenir, Claude boştaysa hemen başlar.
 * İlgili iş zaten açıksa düğme pasifleşir, yanında "Sırada · <zaman>" rozeti,
 * bekliyorsa "Şimdi çalıştır" ve iptal bağlantısı görünür.
 */
export function SiraDugmesi({
  eylem,
  alanlar,
  acikIs,
  children,
  ikon = "pirilti",
  tur = "tonlu",
  boyut = "kucuk",
  genis,
  disabled,
  className = "",
  etiket,
}: {
  eylem: (form: FormData) => Promise<void>;
  alanlar?: Record<string, string | number>;
  acikIs: Is | null;
  children: React.ReactNode;
  ikon?: IkonAd;
  tur?: DugmeTuru;
  boyut?: DugmeBoyutu;
  genis?: boolean;
  disabled?: boolean;
  className?: string;
  /** Görünür metin gizlendiğinde erişilebilir ad. */
  etiket?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${genis ? "flex-col items-stretch" : ""} ${className}`}>
      <EylemFormu eylem={eylem} alanlar={alanlar}>
        <GonderDugmesi
          tur={tur}
          boyut={boyut}
          genis={genis}
          ikon={ikon}
          bekleyenMetin="Başlatılıyor"
          disabled={disabled || !!acikIs}
          etiket={etiket}
        >
          {children}
        </GonderDugmesi>
      </EylemFormu>
      {acikIs && (
        <div className={`flex items-center gap-1 ${genis ? "justify-center" : ""}`}>
          <SiradaRozeti is={acikIs} />
          {acikIs.durum === "bekliyor" && <CalistirDugmesi isId={acikIs.id} />}
          <IsIptalDugmesi isId={acikIs.id} />
        </div>
      )}
    </div>
  );
}
