import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
// Şema, MCP sunucusuyla (mcp/sunucu.mjs) ortak tek dosyada tutulur.
import { BAGLANTI_AYARLARI, semaKur } from "../../mcp/sema.mjs";

// Veritabanı dosyası: uygulama/veri/fikir-atolyesi.db
// Canlıya geçişte VERI_KLASORU ortam değişkeniyle başka bir yere taşınabilir.
export const VERI_KLASORU = process.env.VERI_KLASORU ?? path.join(process.cwd(), "veri");

declare global {
  // Geliştirme sırasında sıcak yeniden yüklemede tek bağlantı kalsın
  var __fikirDb: DatabaseSync | undefined;
}

/** Verilen numaralı süreç hâlâ açık mı (Windows'ta da çalışır). */
export function surecAcik(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

function ac(): DatabaseSync {
  fs.mkdirSync(VERI_KLASORU, { recursive: true });
  const db = new DatabaseSync(path.join(VERI_KLASORU, "fikir-atolyesi.db"));
  // WAL + busy_timeout: MCP sunucusu aynı dosyaya aynı anda yazabilir.
  db.exec(BAGLANTI_AYARLARI);
  semaKur(db);

  // Sunucu kapanırken yarım kalan API işleri "çalışıyor" görünmesin.
  // İş sırasındaki (is_kuyrugu) işlere dokunulmaz; onları Claude oturumları MCP ile yapar.
  const yarimKalan = "Sunucu yeniden başladığı için yarıda kaldı.";
  db.prepare(
    "UPDATE arastirmalar SET durum = 'hata', hata = ?, bitis = datetime('now') WHERE durum = 'calisiyor'",
  ).run(yarimKalan);
  db.prepare(
    "UPDATE agent_calismalari SET durum = 'hata', hata = ?, bitis = datetime('now') WHERE durum = 'calisiyor'",
  ).run(yarimKalan);
  // Claude çalışmaları: yalnızca süreci gerçekten kapanmış olanlar. (Geliştirmede aynı sunucunun
  // başka bir parçası veritabanını yeniden açabilir; çalışan Claude'u yarıda kaldı saymamalı.)
  const calisanlar = db.prepare("SELECT id, pid FROM claude_gorevleri WHERE durum = 'calisiyor'").all() as {
    id: number;
    pid: number | null;
  }[];
  for (const g of calisanlar) {
    if (g.pid && surecAcik(g.pid)) continue;
    db.prepare(
      "UPDATE claude_gorevleri SET durum = 'hata', hata = ?, bitis = datetime('now') WHERE id = ? AND durum = 'calisiyor'",
    ).run(yarimKalan, g.id);
  }
  return db;
}

export const db: DatabaseSync = globalThis.__fikirDb ?? (globalThis.__fikirDb = ac());
