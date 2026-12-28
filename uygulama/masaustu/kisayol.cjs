/* eslint-disable @typescript-eslint/no-require-imports */
// "Fikir Atölyesi.lnk" kısayolunu masaüstüne ve Başlat menüsüne oluşturur (yalnızca Windows).
//
//   npm run masaustu:kisayol                    → masaüstü + Başlat menüsü
//   node masaustu/kisayol.cjs "C:\bir\klasor"   → yalnızca verilen klasöre (deneme için)
//
// Kısayol: hedef node_modules\electron\dist\electron.exe, argüman uygulama klasörü (package.json "main"
// → masaustu/main.cjs), çalışma dizini uygulama klasörü, simge masaustu\simge.ico.
// Kısayola AppUserModelID ("FikirAtolyesi") da yazılır; böylece görev çubuğunda çalışan pencere ile
// sabitlenmiş kısayol aynı simgede birleşir.
// Yollarda Türkçe karakterler olduğu için PowerShell betiği UTF-8 BOM'lu .ps1 dosyası olarak yazılır.

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

if (process.platform !== "win32") {
  console.error("Kısayol betiği yalnızca Windows'ta çalışır.");
  process.exit(1);
}

const UYGULAMA = path.resolve(__dirname, "..");
const SIMGE = path.join(__dirname, "simge.ico");
const AD = "Fikir Atölyesi.lnk";
const ACIKLAMA = "İş fikirlerini ve projeleri takip etme sistemi";
const AUMID = "FikirAtolyesi";

// electron paketi, ikili dosya eksikse onu indirip yolunu döndürür.
let electronExe;
try {
  electronExe = require(path.join(UYGULAMA, "node_modules", "electron"));
} catch (h) {
  console.error("Electron bulunamadı. Önce uygulama klasöründe `npm install` çalıştırın.\n", h.message);
  process.exit(1);
}
if (!fs.existsSync(electronExe)) {
  console.error("Electron çalıştırılabilir dosyası yok:", electronExe);
  process.exit(1);
}
if (!fs.existsSync(SIMGE)) {
  console.error("Simge yok:", SIMGE, "— `npm run masaustu:simge` ile üretin.");
  process.exit(1);
}

const hedefArg = process.argv[2];
const ps = (s) => "'" + String(s).replace(/'/g, "''") + "'";

const betik = `$ErrorActionPreference = 'Stop'
$hedefler = @()
${
  hedefArg
    ? `$hedefler += ${ps(path.resolve(hedefArg))}`
    : `$hedefler += [Environment]::GetFolderPath('Desktop')
$hedefler += [Environment]::GetFolderPath('Programs')`
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class FikirKisayol {
  [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
  class CShellLink {}

  [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("0000010b-0000-0000-C000-000000000046")]
  interface IPersistFile {
    void GetClassID(out Guid pClassID);
    [PreserveSig] int IsDirty();
    void Load([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, uint dwMode);
    void Save([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, [MarshalAs(UnmanagedType.Bool)] bool fRemember);
    void SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string pszFileName);
    void GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string ppszFileName);
  }

  [StructLayout(LayoutKind.Sequential, Pack = 4)]
  public struct PropertyKey { public Guid fmtid; public uint pid; }

  [StructLayout(LayoutKind.Explicit, Size = 24)]
  public struct PropVariant {
    [FieldOffset(0)] public ushort vt;
    [FieldOffset(8)] public IntPtr p;
  }

  [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99")]
  interface IPropertyStore {
    void GetCount(out uint cProps);
    void GetAt(uint iProp, out PropertyKey pkey);
    void GetValue(ref PropertyKey key, out PropVariant pv);
    void SetValue(ref PropertyKey key, ref PropVariant pv);
    void Commit();
  }

  public static void AumidYaz(string lnk, string aumid) {
    var link = new CShellLink();
    var pf = (IPersistFile)link;
    pf.Load(lnk, 2);
    var ps = (IPropertyStore)link;
    var key = new PropertyKey { fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 };
    var pv = new PropVariant { vt = 31, p = Marshal.StringToCoTaskMemUni(aumid) };
    try {
      ps.SetValue(ref key, ref pv);
      ps.Commit();
    } finally {
      Marshal.FreeCoTaskMem(pv.p);
    }
    pf.Save(lnk, true);
    Marshal.ReleaseComObject(link);
  }
}
'@

$kabuk = New-Object -ComObject WScript.Shell
foreach ($klasor in $hedefler) {
  if (-not (Test-Path -LiteralPath $klasor)) { New-Item -ItemType Directory -Force -Path $klasor | Out-Null }
  $yol = Join-Path $klasor ${ps(AD)}
  $k = $kabuk.CreateShortcut($yol)
  $k.TargetPath = ${ps(electronExe)}
  $k.Arguments = '"' + ${ps(UYGULAMA)} + '"'
  $k.WorkingDirectory = ${ps(UYGULAMA)}
  $k.IconLocation = ${ps(SIMGE + ",0")}
  $k.Description = ${ps(ACIKLAMA)}
  $k.WindowStyle = 1
  $k.Save()
  try {
    [FikirKisayol]::AumidYaz($yol, ${ps(AUMID)})
  } catch {
    Write-Warning ("AppUserModelID yazılamadı: " + $_.Exception.Message)
  }
  Write-Output ("Kısayol oluşturuldu: " + $yol)
}
`;

const gecici = path.join(os.tmpdir(), `fikir-kisayol-${process.pid}.ps1`);
fs.writeFileSync(gecici, "\uFEFF" + betik, "utf8");
try {
  const cikti = execFileSync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", gecici],
    { windowsHide: true },
  );
  process.stdout.write(cikti.toString("utf8"));
} catch (h) {
  console.error("Kısayol oluşturulamadı:", h.stderr ? h.stderr.toString() : h.message);
  process.exitCode = 1;
} finally {
  fs.rmSync(gecici, { force: true });
}
