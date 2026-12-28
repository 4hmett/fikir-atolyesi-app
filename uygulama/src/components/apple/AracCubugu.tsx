"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Ikon } from "./Ikon";

/**
 * Yapışkan, yarı saydam araç çubuğu (52px; masaüstü uygulamasında 44px, pencere başlığıyla birleşik).
 * Büyük başlık kaydırılıp gizlenince sayfa adı ortada belirir ve alttaki ince ayırıcı görünür.
 */
export function AracCubugu({
  baslik,
  geri,
  children,
}: {
  baslik: string;
  geri?: { href: string; etiket: string };
  children?: ReactNode;
}) {
  const [kaydi, setKaydi] = useState(false);

  useEffect(() => {
    const bak = () => setKaydi(window.scrollY > 44);
    bak();
    window.addEventListener("scroll", bak, { passive: true });
    return () => window.removeEventListener("scroll", bak);
  }, []);

  return (
    <header
      className={`masaustu-arac cam sticky top-0 z-30 pt-[env(safe-area-inset-top)] transition-[border-color] duration-200 ${
        kaydi ? "hairline-b" : "border-b border-transparent"
      }`}
    >
      <div className="masaustu-arac-ic mx-auto grid h-[52px] max-w-[1120px] grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center gap-3 px-4 sm:px-8">
        <div className="flex min-w-0 items-center">
          {geri && (
            <Link
              href={geri.href}
              className="-ml-2 flex min-w-0 items-center gap-0.5 rounded-[8px] py-1 pr-2 pl-1 text-[15px] text-blue outline-none transition-opacity duration-150 hover:opacity-80 active:opacity-50 focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)]"
            >
              <Ikon ad="sol" boyut={20} kalinlik={2.2} />
              <span className="truncate">{geri.etiket}</span>
            </Link>
          )}
        </div>
        <div
          className={`max-w-[calc(46vw/var(--olcek))] truncate text-center text-[15px] font-semibold tracking-[-0.01em] transition-[opacity,transform] duration-200 lg:max-w-[420px] ${
            kaydi ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
          aria-hidden={!kaydi}
        >
          {baslik}
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2">{children}</div>
      </div>
    </header>
  );
}
