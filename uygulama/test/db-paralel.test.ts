import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

// Derleme sırasında Next.js veritabanını 11 işçiyle aynı anda açar. Yeni bir şema değişikliği varken
// bu, "database is locked" hatasıyla derlemeyi bozmuştu. Aynı durumu ayrı süreçlerle canlandırır.
describe("veritabanını aynı anda açma", () => {
  it("10 süreç aynı anda boş bir veritabanını kurabilir", async () => {
    const klasor = fs.mkdtempSync(path.join(os.tmpdir(), "fikir-paralel-"));
    const dosya = path.join(klasor, "test.db");
    const sema = pathToFileURL(path.resolve("mcp/sema.mjs")).href;
    const betik = `
      const { DatabaseSync } = await import("node:sqlite");
      const { BAGLANTI_AYARLARI, semaKur } = await import(${JSON.stringify(sema)});
      const db = new DatabaseSync(${JSON.stringify(dosya)});
      db.exec(BAGLANTI_AYARLARI);
      semaKur(db);
      db.close();
    `;
    const sonuclar = await Promise.all(
      Array.from(
        { length: 10 },
        () =>
          new Promise<{ kod: number | null; hata: string }>((coz) => {
            const p = spawn(process.execPath, ["--input-type=module", "-e", betik]);
            let hata = "";
            p.stderr.on("data", (d) => (hata += d));
            p.on("close", (kod) => coz({ kod, hata }));
          }),
      ),
    );
    for (const s of sonuclar) expect(s.hata.replace(/.*ExperimentalWarning.*\n?|.*--trace-warnings.*\n?/g, "").trim()).toBe("");
    expect(sonuclar.every((s) => s.kod === 0)).toBe(true);
  }, 60_000);
});
