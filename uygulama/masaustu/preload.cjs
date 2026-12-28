/* eslint-disable @typescript-eslint/no-require-imports */
// Fikir Atölyesi masaüstü preload betiği (sandbox: true, contextIsolation: true).
// - window.masaustu = { platform, surum }  (contextBridge)
// - <html data-masaustu="1">: ön yüz masaüstü düzenini (44px sürüklenebilir başlık alanı) buna göre açar.
//   Preload her sayfa yüklemesinde (yenilemeler dahil) yeniden çalışır; istemci tarafı gezinmelerde
//   öznitelik silinirse MutationObserver geri koyar.

const { contextBridge, ipcRenderer } = require("electron");

let surum = "";
try {
  surum = ipcRenderer.sendSync("masaustu:surum") || "";
} catch {
  surum = "";
}

const api = { platform: process.platform, surum };

// "Tekrar dene" yalnızca uygulamanın kendi açılış/hata ekranında (file:) sunulur.
if (location.protocol === "file:") {
  api.tekrarDene = () => ipcRenderer.send("masaustu:tekrar-dene");
}

contextBridge.exposeInMainWorld("masaustu", Object.freeze(api));

function isaretle() {
  const kok = document.documentElement;
  if (kok && kok.dataset.masaustu !== "1") kok.dataset.masaustu = "1";
  return Boolean(kok);
}

function gozle() {
  const kok = document.documentElement;
  if (!kok) return;
  new MutationObserver(() => isaretle()).observe(kok, {
    attributes: true,
    attributeFilter: ["data-masaustu"],
  });
}

if (isaretle()) {
  gozle();
} else {
  // Belge kökü henüz yoksa ilk fırsatta uygula.
  const ilk = new MutationObserver(() => {
    if (isaretle()) {
      ilk.disconnect();
      gozle();
    }
  });
  ilk.observe(document, { childList: true });
}

window.addEventListener("DOMContentLoaded", isaretle);
