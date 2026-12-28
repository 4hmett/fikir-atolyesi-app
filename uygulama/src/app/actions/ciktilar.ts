"use server";

import { spawn } from "node:child_process";
import { girisGerekli } from "@/lib/auth";
import { fikirGetir } from "@/lib/fikirler";
import { ciktiYolu, klasorCoz } from "@/lib/ciktilar";

/**
 * Fikrin proje klasörünü (ya da içindeki bir dosyayı seçili olarak) Dosya Gezgini'nde açar.
 * Yol veritabanındaki kayıttan gelir; formdan yalnızca göreli dosya adı alınır ve klasör dışına çıkamaz.
 */
export async function klasoruAc(form: FormData) {
  const k = await girisGerekli();
  const f = fikirGetir(k.id, Number(form.get("fikir_id")));
  if (!f) return;
  const klasor = klasorCoz(f.klasor_yolu);
  if (!klasor) return;
  const goreli = String(form.get("yol") ?? "");
  const dosya = goreli ? ciktiYolu(klasor, goreli) : null;
  const args = process.platform === "win32" ? (dosya ? [`/select,"${dosya}"`] : [`"${klasor}"`]) : [dosya ?? klasor];
  const komut = process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open";
  try {
    spawn(komut, process.platform === "darwin" && dosya ? ["-R", dosya] : args, {
      detached: true,
      stdio: "ignore",
      windowsVerbatimArguments: true,
    }).unref();
  } catch {
    /* açılamadı */
  }
}
