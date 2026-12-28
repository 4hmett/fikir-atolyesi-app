/* eslint-disable @typescript-eslint/no-require-imports */
// Fikir Atölyesi uygulama simgesini üretir: masaustu/simge.png (512) ve masaustu/simge.ico (256/128/64/48/32/16).
// Çalıştırma: npm run masaustu:simge  (= electron masaustu/simge-uret.cjs)
// Yeni paket gerekmez: SVG, gizli bir Electron penceresinde <canvas>'a çizilir, PNG olarak alınır;
// ICO dosyası PNG gömülü ICO biçiminde (Windows Vista+) elle yazılır.
// Tasarım: docs/TASARIM.md "Uygulama simgesi" + src/components/apple/Simgeler.tsx UygulamaSimgesi.

const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const KLASOR = __dirname;
const ICO_BOYUTLARI = [256, 128, 64, 48, 32, 16];

/** Verilen piksel boyutu için simge SVG'si. Küçük boyutlarda çizgiler kalınlaşır, ayrıntı azalır. */
function simgeSvg(n) {
  // Windows simgelerinde kenarda çok az boşluk bırakılır; 32px altı tam dolu çizilir.
  const kenar = n >= 48 ? n / 32 : 0;
  const k = n - kenar * 2; // squircle kenar uzunluğu
  const r = k * 0.225;
  const g = k * 0.62; // glif kutusu
  const ox = kenar + (k - g) / 2;
  const oy = kenar + (k - g) / 2;
  const olcek = g / 24;
  // Glif çizgi kalınlığı (24 birimlik görünüm kutusunda).
  const cizgi = n >= 64 ? 1.35 : n >= 32 ? 1.7 : 2.1;
  const ok = n >= 64
    ? `<path d="M12 16.3v-3.6m-1.5-1.6 1.5 1.6 1.5-1.6" stroke-width="${cizgi * 0.85}" opacity="0.85"/>`
    : "";
  const icCizgi = n >= 48
    ? `<rect x="${kenar + 0.5}" y="${kenar + 0.5}" width="${k - 1}" height="${k - 1}" rx="${r - 0.5}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 ${n} ${n}">
  <defs>
    <linearGradient id="zemin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5E5CE6"/>
      <stop offset="1" stop-color="#0A84FF"/>
    </linearGradient>
    <linearGradient id="parlak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.18"/>
      <stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="golge" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.8" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.12"/>
    </linearGradient>
  </defs>
  <rect x="${kenar}" y="${kenar}" width="${k}" height="${k}" rx="${r}" fill="url(#zemin)"/>
  <rect x="${kenar}" y="${kenar}" width="${k}" height="${k}" rx="${r}" fill="url(#parlak)"/>
  <rect x="${kenar}" y="${kenar}" width="${k}" height="${k}" rx="${r}" fill="url(#golge)"/>
  ${icCizgi}
  <g transform="translate(${ox} ${oy}) scale(${olcek})" fill="none" stroke="#FFFFFF" stroke-width="${cizgi}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9.3 17.3h5.4M10.1 20.2h3.8"/>
    <path d="M12 3.6a5.9 5.9 0 0 0-3.6 10.6c.7.6 1 1.3 1 2.1v.4h5.2v-.4c0-.8.3-1.5 1-2.1A5.9 5.9 0 0 0 12 3.6Z"/>
    ${ok}
  </g>
</svg>`;
}

/** SVG'yi pencere içinde canvas'a çizip PNG baytlarını döndürür. */
async function pngUret(pencere, n) {
  const svg = simgeSvg(n);
  const kod = `(async () => {
    const svg = ${JSON.stringify(svg)};
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = ${n}; c.height = ${n};
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, ${n}, ${n});
    ctx.drawImage(img, 0, 0, ${n}, ${n});
    return c.toDataURL("image/png");
  })()`;
  const dataUrl = await pencere.webContents.executeJavaScript(kod);
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

/** PNG gömülü ICO dosyası: 6 baytlık başlık + her görüntü için 16 baytlık dizin girdisi + PNG verileri. */
function icoYaz(goruntuler) {
  const baslik = Buffer.alloc(6);
  baslik.writeUInt16LE(0, 0); // ayrılmış
  baslik.writeUInt16LE(1, 2); // tür: 1 = simge
  baslik.writeUInt16LE(goruntuler.length, 4);
  const dizin = Buffer.alloc(16 * goruntuler.length);
  let konum = 6 + dizin.length;
  goruntuler.forEach(({ n, png }, i) => {
    const o = i * 16;
    dizin.writeUInt8(n >= 256 ? 0 : n, o); // genişlik (0 = 256)
    dizin.writeUInt8(n >= 256 ? 0 : n, o + 1); // yükseklik
    dizin.writeUInt8(0, o + 2); // renk sayısı
    dizin.writeUInt8(0, o + 3); // ayrılmış
    dizin.writeUInt16LE(1, o + 4); // düzlem
    dizin.writeUInt16LE(32, o + 6); // bit derinliği
    dizin.writeUInt32LE(png.length, o + 8);
    dizin.writeUInt32LE(konum, o + 12);
    konum += png.length;
  });
  return Buffer.concat([baslik, dizin, ...goruntuler.map((g) => g.png)]);
}

app.whenReady().then(async () => {
  const pencere = new BrowserWindow({
    show: false,
    width: 600,
    height: 600,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  try {
    await pencere.loadURL("data:text/html;charset=utf-8,<!doctype html><title>simge</title>");
    const png512 = await pngUret(pencere, 512);
    fs.writeFileSync(path.join(KLASOR, "simge.png"), png512);
    const goruntuler = [];
    for (const n of ICO_BOYUTLARI) goruntuler.push({ n, png: await pngUret(pencere, n) });
    fs.writeFileSync(path.join(KLASOR, "simge.ico"), icoYaz(goruntuler));
    console.log("Simgeler üretildi: masaustu/simge.png (512), masaustu/simge.ico (" + ICO_BOYUTLARI.join(", ") + ")");
    app.exit(0);
  } catch (hata) {
    console.error("Simge üretilemedi:", hata);
    app.exit(1);
  }
});
