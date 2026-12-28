import type { ReactNode } from "react";
import { AracCubugu } from "./AracCubugu";

/**
 * Her sayfanın iskeleti: yapışkan araç çubuğu + içerikle birlikte kayan büyük başlık.
 * İçerik genişliği en fazla 1120px; kenar boşluğu 32px (mobilde 16px).
 */
export function Sayfa({
  baslik,
  ustBilgi,
  altBaslik,
  geri,
  eylemler,
  ust,
  children,
  dar,
}: {
  baslik: string;
  ustBilgi?: ReactNode;
  altBaslik?: ReactNode;
  geri?: { href: string; etiket: string };
  eylemler?: ReactNode;
  ust?: ReactNode;
  children: ReactNode;
  dar?: boolean;
}) {
  return (
    <>
      <AracCubugu baslik={baslik} geri={geri}>
        {eylemler}
      </AracCubugu>
      <div className={`mx-auto w-full animate-belir px-4 pb-16 sm:px-8 ${dar ? "max-w-[760px]" : "max-w-[1120px]"}`}>
        <div className="pt-1 pb-6">
          {ustBilgi && <div className="mb-2 flex flex-wrap items-center gap-2">{ustBilgi}</div>}
          <h1 className="text-[30px] leading-[1.12] font-bold tracking-[-0.022em] text-balance sm:text-[34px]">
            {baslik}
          </h1>
          {altBaslik && <div className="mt-1.5 text-[15px] text-label-secondary">{altBaslik}</div>}
        </div>
        {ust && <div className="mb-6">{ust}</div>}
        {children}
      </div>
    </>
  );
}
