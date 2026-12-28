"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cikisYap } from "@/app/actions/auth";

const ORTAK_ANAHTAR = "fa_son_etkinlik";
const UYARI_SN = 60;

function cikisaGit() {
  try {
    if ("Notification" in window && Notification.permission === "granted")
      new Notification("Fikir Atölyesi", {
        body: "Bir süre işlem yapılmadığı için oturumun güvenlik amacıyla kapatıldı.",
      });
  } catch {
    /* bildirim gösterilemedi */
  }
  window.location.href = "/giris?neden=hareketsiz";
}

/**
 * Hareketsizlikte otomatik çıkış: kullanıcının panelde bir şey yapıp yapmadığını izler ve sunucuya nabız gönderir.
 * Süreyi sunucu tutar (arka planda iş varsa süre işlemez). Son 1 dakikada uyarı gösterilir.
 */
export function HareketsizlikIzleyici({ sureDk }: { sureDk: number }) {
  const sonEtkinlik = useRef(Date.now());
  const sonNabiz = useRef(0);
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [kalan, setKalan] = useState<number | null>(null);
  const uyari = kalan != null && kalan <= UYARI_SN;
  const uyariRef = useRef(false);
  uyariRef.current = uyari;

  const nabiz = useCallback(async () => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    const etkin = sonEtkinlik.current > sonNabiz.current;
    sonNabiz.current = Date.now();
    let sonrakiMs = 30_000;
    try {
      const r = await fetch("/api/oturum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etkin }),
        cache: "no-store",
      });
      const v = (await r.json().catch(() => null)) as { durum?: string; kalanSn?: number | null; neden?: string } | null;
      if (r.status === 401 || v?.durum === "kapandi") {
        if (v?.neden === "hareketsiz") cikisaGit();
        else window.location.href = "/giris";
        return;
      }
      const k = typeof v?.kalanSn === "number" ? v.kalanSn : null;
      setKalan(k);
      if (k != null) sonrakiMs = k <= UYARI_SN + 30 ? Math.max(1000, Math.min(5000, k * 1000)) : 30_000;
    } catch {
      sonrakiMs = 15_000; // sunucuya ulaşılamadı; az sonra tekrar
    }
    zamanlayici.current = setTimeout(nabiz, sonrakiMs);
  }, []);

  useEffect(() => {
    if (!sureDk) return;
    let sonFare = 0;
    const etkinlik = (e?: Event) => {
      const simdi = Date.now();
      if (e?.type === "mousemove") {
        if (simdi - sonFare < 5000) return;
        sonFare = simdi;
      }
      sonEtkinlik.current = simdi;
      try {
        localStorage.setItem(ORTAK_ANAHTAR, String(simdi));
      } catch {
        /* depolama kapalı */
      }
      // Uyarı açıkken hemen bildir ki uyarı kapansın.
      if (uyariRef.current) void nabiz();
    };
    const olaylar = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const;
    for (const o of olaylar) window.addEventListener(o, etkinlik, { passive: true });
    window.addEventListener("scroll", etkinlik, { passive: true, capture: true });
    // Başka sekmedeki etkinlik de sayılsın.
    const depo = (e: StorageEvent) => {
      if (e.key === ORTAK_ANAHTAR && e.newValue) sonEtkinlik.current = Math.max(sonEtkinlik.current, Number(e.newValue));
    };
    window.addEventListener("storage", depo);
    // Pencereye geri dönünce hemen kontrol et (uzun süre kapalı kaldıysa oturum çoktan kapanmış olabilir).
    const gorunur = () => {
      if (document.visibilityState === "visible") void nabiz();
    };
    document.addEventListener("visibilitychange", gorunur);
    void nabiz();
    return () => {
      for (const o of olaylar) window.removeEventListener(o, etkinlik);
      window.removeEventListener("scroll", etkinlik, { capture: true });
      window.removeEventListener("storage", depo);
      document.removeEventListener("visibilitychange", gorunur);
      if (zamanlayici.current) clearTimeout(zamanlayici.current);
    };
  }, [sureDk, nabiz]);

  // Uyarı açıkken saniye saniye geri say.
  useEffect(() => {
    if (!uyari) return;
    const t = setInterval(() => setKalan((k) => (k == null ? k : Math.max(0, k - 1))), 1000);
    return () => clearInterval(t);
  }, [uyari]);

  if (!sureDk || !uyari) return null;

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/35 px-4 backdrop-blur-[2px]">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="hareketsiz-baslik"
        aria-describedby="hareketsiz-aciklama"
        className="w-full max-w-[300px] overflow-hidden rounded-[14px] bg-surface/95 text-center shadow-sheet backdrop-blur-2xl"
      >
        <div className="px-4 pt-5 pb-4">
          <p id="hareketsiz-baslik" className="text-[17px] font-semibold">
            Hâlâ burada mısın?
          </p>
          <p id="hareketsiz-aciklama" className="mt-1.5 text-[13px] leading-snug text-label-secondary">
            Bir süredir işlem yapılmadı. Güvenliğin için{" "}
            <span className="tnum font-semibold text-label">{kalan} saniye</span> sonra oturumun kapatılacak.
          </p>
        </div>
        <div className="grid grid-cols-2 hairline-t">
          <form action={cikisYap} className="flex">
            <button type="submit" className="min-h-11 flex-1 text-[17px] text-ink-red outline-none hover:bg-fill/50">
              Çıkış yap
            </button>
          </form>
          <button
            type="button"
            autoFocus
            onClick={() => {
              sonEtkinlik.current = Date.now();
              void nabiz();
            }}
            className="min-h-11 border-l-[length:var(--hair)] border-separator text-[17px] font-semibold text-blue outline-none hover:bg-fill/50"
          >
            Devam et
          </button>
        </div>
      </div>
    </div>
  );
}
