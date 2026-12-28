/* eslint-disable @typescript-eslint/no-require-imports */
// Fikir Atölyesi masaüstü sarmalayıcısı (Electron ana süreci). Ayrıntılar: docs/MASAUSTU.md
//
// Akış: tek örnek kilidi → localhost:3000'de Fikir Atölyesi çalışıyorsa ona bağlan →
// değilse (gerekirse önce `next build`) sistemdeki `node` ile `next start -p 3000` başlat →
// hazır olunca pencere http://localhost:3000'e gider. Pencere kapanınca kendi başlattığı
// sunucuyu süreç ağacıyla kapatır. Günlük: uygulama/veri/masaustu.log

const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, screen, shell } = require("electron");
const { spawn, execFile, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const UYGULAMA = path.resolve(__dirname, "..");
const PORT = 3000;
const ADRES = `http://127.0.0.1:${PORT}`;
const NEXT_BIN = path.join(UYGULAMA, "node_modules", "next", "dist", "bin", "next");
const VERI = path.join(UYGULAMA, "veri");
const GUNLUK = path.join(VERI, "masaustu.log");
const SIMGE = path.join(__dirname, process.platform === "win32" ? "simge.ico" : "simge.png");
const BASLIK_YUKSEKLIGI = 44;
const HAZIR_BEKLEME_MS = 120_000;

// ---------------------------------------------------------------- günlük

function gunluk(...parcalar) {
  const satir = `[${new Date().toISOString()}] ${parcalar.join(" ")}\n`;
  try {
    fs.mkdirSync(VERI, { recursive: true });
    fs.appendFileSync(GUNLUK, satir);
  } catch {
    /* günlük yazılamazsa uygulama yine çalışsın */
  }
}

function gunlukDondur() {
  try {
    if (fs.statSync(GUNLUK).size > 2 * 1024 * 1024) fs.renameSync(GUNLUK, GUNLUK + ".eski");
  } catch {
    /* dosya yok */
  }
}

// ---------------------------------------------------------------- tek örnek

app.setName("Fikir Atölyesi");
app.setPath("userData", path.join(app.getPath("appData"), "Fikir Atölyesi"));
if (process.platform === "win32") app.setAppUserModelId("FikirAtolyesi");

const kilit = app.requestSingleInstanceLock();
if (!kilit) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!pencere) return;
    if (pencere.isMinimized()) pencere.restore();
    pencere.show();
    pencere.focus();
    yeniSurumuSor();
  });
  app.whenReady().then(hazir);
}

/** @type {BrowserWindow | null} */
let pencere = null;
/** Bu uygulamanın başlattığı `next start` süreci. */
let sunucu = null;
let kapaniyor = false;
let aciliyor = false;
let uygulamaYuklendi = false;
let sonCikti = [];

// ---------------------------------------------------------------- tema ve pencere durumu

function temaRenkleri() {
  return nativeTheme.shouldUseDarkColors
    ? { zemin: "#000000", simge: "#F5F5F7" }
    : { zemin: "#F5F5F7", simge: "#1D1D1F" };
}

function overlay() {
  const r = temaRenkleri();
  return { color: r.zemin, symbolColor: r.simge, height: BASLIK_YUKSEKLIGI };
}

const DURUM_DOSYASI = () => path.join(app.getPath("userData"), "pencere.json");

function durumOku() {
  const varsayilan = { width: 1280, height: 820 };
  try {
    const d = JSON.parse(fs.readFileSync(DURUM_DOSYASI(), "utf8"));
    const genislik = Math.max(960, Number(d.width) || 1280);
    const yukseklik = Math.max(640, Number(d.height) || 820);
    const sonuc = { width: genislik, height: yukseklik, maximized: Boolean(d.maximized) };
    if (Number.isFinite(d.x) && Number.isFinite(d.y)) {
      // Kayıtlı konum hâlâ bir ekranın içinde mi (ekran çıkarılmış olabilir)?
      const gorunur = screen.getAllDisplays().some(({ workArea: a }) =>
        d.x + 100 > a.x && d.x < a.x + a.width - 100 && d.y >= a.y - 10 && d.y < a.y + a.height - 50,
      );
      if (gorunur) Object.assign(sonuc, { x: d.x, y: d.y });
    }
    return sonuc;
  } catch {
    return varsayilan;
  }
}

function durumYaz() {
  if (!pencere || pencere.isDestroyed()) return;
  try {
    const b = pencere.getNormalBounds();
    fs.mkdirSync(app.getPath("userData"), { recursive: true });
    fs.writeFileSync(DURUM_DOSYASI(), JSON.stringify({ ...b, maximized: pencere.isMaximized() }, null, 2));
  } catch (h) {
    gunluk("Pencere durumu kaydedilemedi:", String(h));
  }
}

// ---------------------------------------------------------------- gezinme kuralları

function ic(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1") && u.port === String(PORT);
  } catch {
    return false;
  }
}

function disariAc(url) {
  try {
    const u = new URL(url);
    if (u.protocol === "http:" || u.protocol === "https:") shell.openExternal(u.toString());
  } catch {
    /* geçersiz adres */
  }
}

// ---------------------------------------------------------------- pencere

function pencereOlustur() {
  const d = durumOku();
  pencere = new BrowserWindow({
    width: d.width,
    height: d.height,
    x: d.x,
    y: d.y,
    minWidth: 960,
    minHeight: 640,
    title: "Fikir Atölyesi",
    icon: SIMGE,
    show: false,
    backgroundColor: temaRenkleri().zemin,
    titleBarStyle: "hidden",
    titleBarOverlay: overlay(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  pencere.setMenuBarVisibility(false);
  if (d.maximized) pencere.maximize();

  pencere.once("ready-to-show", () => pencere && pencere.show());

  const wc = pencere.webContents;
  wc.setWindowOpenHandler(({ url }) => {
    if (ic(url)) wc.loadURL(url);
    else disariAc(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (olay, url) => {
    if (ic(url) || url.startsWith("file:")) return;
    olay.preventDefault();
    disariAc(url);
  });
  wc.on("will-redirect", (olay, url) => {
    if (ic(url) || url.startsWith("file:")) return;
    olay.preventDefault();
    disariAc(url);
  });
  wc.on("did-finish-load", () => {
    const url = wc.getURL();
    if (ic(url) && !uygulamaYuklendi) {
      uygulamaYuklendi = true;
      gunluk("Pencere yüklendi:", url);
    }
  });
  wc.on("did-fail-load", (_o, kod, aciklama, url, anaCerceve) => {
    if (!anaCerceve || kod === -3 || !ic(url) || kapaniyor) return; // -3: iptal (yeni gezinme)
    gunluk("Sayfa yüklenemedi:", url, kod, aciklama);
    hataGoster("Fikir Atölyesi sunucusuna bağlanılamadı. Sunucu kapanmış olabilir.");
  });
  wc.on("render-process-gone", (_o, ayrinti) => {
    gunluk("Sayfa süreci kapandı:", ayrinti.reason);
    if (!kapaniyor && ayrinti.reason !== "clean-exit") wc.reload();
  });
  // Menü çubuğu olmadığı için yenileme kısayolları elle.
  wc.on("before-input-event", (olay, girdi) => {
    if (girdi.type !== "keyDown") return;
    const yenile = girdi.key === "F5" || ((girdi.control || girdi.meta) && girdi.key.toLowerCase() === "r");
    if (yenile) {
      olay.preventDefault();
      wc.reload();
    }
  });

  pencere.on("close", durumYaz);
  pencere.on("closed", () => {
    pencere = null;
  });
}

function acilisGoster(durum, mesaj) {
  if (!pencere || pencere.isDestroyed()) return;
  const query = { durum };
  if (mesaj) query.mesaj = mesaj;
  pencere.loadFile(path.join(__dirname, "acilis.html"), { query }).catch(() => {});
}

function hataGoster(mesaj) {
  gunluk("HATA:", mesaj.replace(/\n/g, " | "));
  acilisGoster("hata", mesaj);
}

// ---------------------------------------------------------------- sunucu denetimi

/**
 * localhost:3000'de ne var? "bizim" (Fikir Atölyesi yanıt veriyor), "baska" (başka bir uygulama), "yok".
 * /giris oturum gerektirmez; sayfa başlığında "Fikir Atölyesi" geçer.
 */
function sunucuyuYokla() {
  return new Promise((coz) => {
    const istek = http.get(
      { host: "localhost", port: PORT, path: "/giris", timeout: 4000, headers: { accept: "text/html" } },
      (yanit) => {
        let govde = "";
        yanit.setEncoding("utf8");
        yanit.on("data", (p) => {
          if (govde.length < 400_000) govde += p;
        });
        yanit.on("end", () => {
          if (govde.includes("Fikir Atölyesi")) return coz("bizim");
          // Derleme/ön ısınma sırasında 5xx dönebilir; Next.js yanıtıysa "baska" sayma.
          if ((yanit.statusCode ?? 0) >= 500 && String(yanit.headers["x-powered-by"] ?? "").includes("Next.js")) {
            return coz("hazirlaniyor");
          }
          coz("baska");
        });
        yanit.on("error", () => coz("yok"));
      },
    );
    istek.on("timeout", () => {
      istek.destroy();
      coz("baska");
    });
    istek.on("error", () => coz("yok"));
  });
}

function bekle(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Sistemdeki node'u bulur ve sürümünü denetler (node:sqlite için Node 22.5+; önerilen 24). */
async function nodeBul() {
  const adaylar = ["node"];
  if (process.platform === "win32") {
    for (const kok of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]) {
      if (kok) adaylar.push(path.join(kok, "nodejs", "node.exe"), path.join(kok, "Programs", "nodejs", "node.exe"));
    }
  }
  for (const aday of adaylar) {
    const surum = await new Promise((coz) => {
      execFile(aday, ["-v"], { windowsHide: true, timeout: 10_000, env: altSurecOrtami() }, (h, cikti) =>
        coz(h ? null : String(cikti).trim()),
      );
    });
    if (!surum) continue;
    const [buyuk, kucuk] = surum.replace(/^v/, "").split(".").map(Number);
    if (buyuk > 22 || (buyuk === 22 && kucuk >= 5)) return { yol: aday, surum };
    throw new Error(
      `Sistemdeki Node.js sürümü (${surum}) çok eski. Fikir Atölyesi için Node.js 24 gerekiyor (https://nodejs.org).`,
    );
  }
  throw new Error("Node.js bulunamadı. Fikir Atölyesi'nin çalışması için Node.js 24 kurulu olmalı (https://nodejs.org).");
}

function altSurecOrtami() {
  const ortam = { ...process.env };
  delete ortam.ELECTRON_RUN_AS_NODE;
  delete ortam.ELECTRON_NO_ATTACH_CONSOLE;
  delete ortam.NODE_OPTIONS;
  delete ortam.NODE_ENV; // next build/start kendisi "production" yapar
  return ortam;
}

/** En yeni değişiklik zamanı (ms) — klasörleri özyinelemeli tarar. */
function enYeni(yol) {
  let st;
  try {
    st = fs.statSync(yol);
  } catch {
    return 0;
  }
  if (!st.isDirectory()) return st.mtimeMs;
  let en = 0;
  for (const ad of fs.readdirSync(yol)) {
    if (ad === "node_modules" || ad.startsWith(".")) continue;
    en = Math.max(en, enYeni(path.join(yol, ad)));
  }
  return en;
}

function derlemeGerekli() {
  const buildId = path.join(UYGULAMA, ".next", "BUILD_ID");
  let derleme;
  try {
    derleme = fs.statSync(buildId).mtimeMs;
  } catch {
    return "derleme yok";
  }
  const kaynaklar = ["src", "mcp", "package.json"];
  for (const ad of fs.readdirSync(UYGULAMA)) if (/^next\.config\./.test(ad)) kaynaklar.push(ad);
  const enYeniKaynak = Math.max(...kaynaklar.map((k) => enYeni(path.join(UYGULAMA, k))));
  return enYeniKaynak > derleme ? "kaynak kod derlemeden yeni" : null;
}

function ciktiyiBagla(surec, etiket) {
  sonCikti = [];
  const yaz = (parca) => {
    const metin = String(parca);
    for (const satir of metin.split(/\r?\n/)) {
      if (!satir.trim()) continue;
      gunluk(`[${etiket}]`, satir);
      sonCikti.push(satir);
      if (sonCikti.length > 15) sonCikti.shift();
    }
  };
  surec.stdout?.on("data", yaz);
  surec.stderr?.on("data", yaz);
}

function derle(node) {
  return new Promise((coz, reddet) => {
    gunluk("next build başlıyor…");
    const s = spawn(node, [NEXT_BIN, "build"], {
      cwd: UYGULAMA,
      env: altSurecOrtami(),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    sunucu = s; // pencere kapanırsa derleme de durdurulsun
    ciktiyiBagla(s, "build");
    s.on("error", (h) => reddet(new Error("Derleme başlatılamadı: " + h.message)));
    s.on("exit", (kod) => {
      if (sunucu === s) sunucu = null;
      if (kapaniyor) return reddet(new Error("kapanıyor"));
      if (kod === 0) {
        gunluk("next build tamamlandı.");
        coz();
      } else {
        reddet(
          new Error(
            `Uygulama derlenemedi (next build, çıkış kodu ${kod}).\n\n` + sonCikti.slice(-6).join("\n"),
          ),
        );
      }
    });
  });
}

function sunucuBaslat(node) {
  // Yalnızca bu bilgisayardan erişilsin (yerel ağa açılmasın).
  gunluk(`next start -p ${PORT} -H 127.0.0.1 başlıyor (node: ${node})…`);
  const s = spawn(node, [NEXT_BIN, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: UYGULAMA,
    env: altSurecOrtami(),
    windowsHide: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  sunucu = s;
  ciktiyiBagla(s, "sunucu");
  s.on("error", (h) => gunluk("Sunucu süreci hatası:", h.message));
  s.on("exit", (kod, sinyal) => {
    gunluk(`Sunucu süreci kapandı (kod ${kod}, sinyal ${sinyal}).`);
    if (sunucu === s) sunucu = null;
    if (!kapaniyor && !aciliyor) {
      hataGoster("Fikir Atölyesi sunucusu beklenmedik biçimde kapandı.\n\n" + sonCikti.slice(-6).join("\n"));
    }
  });
  return s;
}

/** Başlattığımız süreci (alt süreçleriyle birlikte) kapatır. */
function sunucuyuDurdur() {
  const s = sunucu;
  sunucu = null;
  if (!s || s.exitCode !== null || s.pid === undefined) return;
  gunluk(`Sunucu kapatılıyor (pid ${s.pid})…`);
  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/pid", String(s.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
    } else {
      process.kill(-s.pid, "SIGTERM");
    }
  } catch (h) {
    gunluk("Sunucu kapatılamadı:", String(h && h.message));
  }
}

async function hazirBekle(s) {
  const son = Date.now() + HAZIR_BEKLEME_MS;
  while (Date.now() < son) {
    if (kapaniyor) throw new Error("kapanıyor");
    if (s.exitCode !== null) {
      throw new Error(
        "Fikir Atölyesi sunucusu başlatılamadı.\n\n" + (sonCikti.slice(-6).join("\n") || "Ayrıntı yok."),
      );
    }
    const d = await sunucuyuYokla();
    if (d === "bizim") return;
    await bekle(400);
  }
  throw new Error("Fikir Atölyesi sunucusu zamanında yanıt vermedi (2 dakika).");
}

// ---------------------------------------------------------------- yeni sürüm

let soruluyor = false;

/**
 * Uygulama açıkken kısayola yeniden tıklanınca: kaynak kod açık sürümden yeniyse
 * "yeniden başlatılsın mı?" diye sorar. Evet → sunucu kapatılır, derlenir ve yeniden açılır.
 * Yalnızca bu uygulamanın başlattığı sunucu için (başka yerden çalışan sunucuya dokunulmaz).
 */
async function yeniSurumuSor() {
  if (soruluyor || aciliyor || kapaniyor || !pencere || !sunucu) return;
  if (!derlemeGerekli()) return;
  soruluyor = true;
  try {
    const { response } = await dialog.showMessageBox(pencere, {
      type: "info",
      buttons: ["Yeniden başlat", "Sonra"],
      defaultId: 0,
      cancelId: 1,
      title: "Fikir Atölyesi",
      message: "Yeni sürüm hazır",
      detail:
        "Fikir Atölyesi'nde yeni değişiklikler var. Yeniden başlatınca yaklaşık 15 saniye hazırlanır.\n" +
        "Claude şu an bir iş yapıyorsa yarıda kesilir.",
    });
    if (response !== 0 || kapaniyor) return;
    gunluk("Yeni sürüm için yeniden başlatılıyor…");
    sunucuyuDurdur();
    await bekle(800);
    await ac();
  } finally {
    soruluyor = false;
  }
}

// ---------------------------------------------------------------- açılış akışı

async function ac() {
  if (aciliyor || kapaniyor) return;
  aciliyor = true;
  uygulamaYuklendi = false;
  try {
    sunucuyuDurdur(); // "Tekrar dene"de yarım kalmış süreç varsa
    acilisGoster("aciliyor");

    let durum = await sunucuyuYokla();
    if (durum === "hazirlaniyor") {
      await bekle(1500);
      durum = await sunucuyuYokla();
    }
    if (durum === "bizim") {
      gunluk(`${ADRES} zaten çalışıyor; ona bağlanılıyor.`);
    } else if (durum === "baska" || durum === "hazirlaniyor") {
      throw new Error(
        `${PORT} numaralı bağlantı noktası başka bir uygulama tarafından kullanılıyor.\n` +
          `O uygulamayı kapatıp yeniden deneyin.`,
      );
    } else {
      const node = await nodeBul();
      gunluk(`Node.js bulundu: ${node.yol} (${node.surum})`);
      const neden = derlemeGerekli();
      if (neden) {
        gunluk("Derleme gerekli:", neden);
        acilisGoster("hazirlaniyor");
        await derle(node.yol);
        acilisGoster("aciliyor");
      }
      const s = sunucuBaslat(node.yol);
      await hazirBekle(s);
      gunluk("Sunucu hazır.");
    }
    if (kapaniyor || !pencere) return;
    await pencere.loadURL(ADRES).catch(() => {}); // hatası did-fail-load'da ele alınır
  } catch (h) {
    if (kapaniyor) return;
    sunucuyuDurdur();
    hataGoster(String((h && h.message) || h));
  } finally {
    aciliyor = false;
  }
}

function hazir() {
  gunlukDondur();
  gunluk(`--- Fikir Atölyesi masaüstü açılıyor (Electron ${process.versions.electron}, sürüm ${app.getVersion()}) ---`);
  if (process.platform !== "darwin") Menu.setApplicationMenu(null);

  ipcMain.on("masaustu:surum", (olay) => {
    olay.returnValue = app.getVersion();
  });
  ipcMain.on("masaustu:tekrar-dene", (olay) => {
    if (pencere && olay.sender === pencere.webContents) ac();
  });

  nativeTheme.on("updated", () => {
    if (!pencere || pencere.isDestroyed()) return;
    try {
      pencere.setTitleBarOverlay(overlay());
    } catch {
      /* macOS'ta overlay rengi desteklenmez */
    }
    pencere.setBackgroundColor(temaRenkleri().zemin);
  });

  pencereOlustur();
  ac();
}

app.on("window-all-closed", () => {
  kapaniyor = true;
  sunucuyuDurdur();
  app.quit();
});

app.on("before-quit", () => {
  kapaniyor = true;
});

app.on("will-quit", () => {
  if (!kilit) return;
  sunucuyuDurdur();
  gunluk("--- Fikir Atölyesi masaüstü kapandı ---");
});
