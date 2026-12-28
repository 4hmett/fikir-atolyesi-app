// Sunucu açılışında bir kez çalışır. Pazar araştırması zamanlayıcısını ve günlük yedeği kurar.

declare global {
  var __fikirZamanlayici: ReturnType<typeof setInterval> | undefined;
}

export async function register() {
  // Yalnızca Node.js çalışma ortamında (Edge'de node:sqlite yok).
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Geliştirmede sıcak yeniden yüklemede ikinci bir zamanlayıcı kurulmasın.
  if (globalThis.__fikirZamanlayici) return;

  const { zamanlayici } = await import("./lib/agentler/kontrol");
  const { otomatikCalistir } = await import("./lib/claude-gorev");
  const { gunlukYedek } = await import("./lib/yedek");
  const tik = () => {
    // Günde bir kez veritabanı yedeği (veri/yedek, son 14 gün).
    try {
      const y = gunlukYedek();
      if (y) console.log(`[yedek] ${y.ad} alındı`);
    } catch (e) {
      console.error("[yedek]", e instanceof Error ? e.message : e);
    }
    try {
      zamanlayici();
    } catch (e) {
      console.error("[zamanlayici]", e instanceof Error ? e.message : e);
    }
    // "Bekleyen işleri otomatik yap" açıksa Claude'u başlat (abonelikle, ücretsiz).
    try {
      otomatikCalistir();
    } catch (e) {
      console.error("[claude-otomatik]", e instanceof Error ? e.message : e);
    }
  };
  globalThis.__fikirZamanlayici = setInterval(tik, 60_000);
  // Sunucunun kapanmasını engellemesin.
  globalThis.__fikirZamanlayici.unref?.();
  // İlk kontrolü açılıştan kısa süre sonra yap.
  setTimeout(tik, 15_000).unref?.();
}
