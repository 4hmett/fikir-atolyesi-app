import "server-only";
import { db } from "../db";
import type { AgentId } from "../agent-tanimlari";
import type { OneriTuru } from "../zeka";

/** Fikir hâlâ var mı ve bu kullanıcıya mı ait. */
export function fikirSahibi(kid: number, fikirId: number): boolean {
  return !!db.prepare("SELECT 1 FROM fikirler WHERE id = ? AND kullanici_id = ?").get(fikirId, kid);
}

export function calismaBaslat(kid: number, agent: AgentId, fikirId: number | null): number {
  const r = db
    .prepare("INSERT INTO agent_calismalari (kullanici_id, agent, fikir_id, durum) VALUES (?, ?, ?, 'calisiyor')")
    .run(kid, agent, fikirId);
  return Number(r.lastInsertRowid);
}

// Yalnızca hâlâ "çalışıyor" olan kayıt kapatılır (süresi dolmuş bir işin geç gelen sonucu üzerine yazmasın).
export function calismaBitir(id: number, ozet: string) {
  db.prepare(
    "UPDATE agent_calismalari SET durum = 'tamam', ozet = ?, bitis = datetime('now') WHERE id = ? AND durum = 'calisiyor'",
  ).run(
    ozet,
    id,
  );
}

export function calismaHata(id: number, hata: string) {
  db.prepare(
    "UPDATE agent_calismalari SET durum = 'hata', hata = ?, bitis = datetime('now') WHERE id = ? AND durum = 'calisiyor'",
  ).run(
    hata,
    id,
  );
}

/** Tek seferlik, hemen biten bir agent kaydı (ör. Kontrol'ün yönlendirme kararı). */
export function anlikCalisma(kid: number, agent: AgentId, fikirId: number | null, ozet: string, hata?: string) {
  const id = calismaBaslat(kid, agent, fikirId);
  if (hata) calismaHata(id, hata);
  else calismaBitir(id, ozet);
}

export function oneriEkle(
  kid: number,
  fikirId: number | null,
  agent: AgentId,
  tur: OneriTuru,
  baslik: string,
  metin: string,
) {
  db.prepare(
    "INSERT INTO oneriler (kullanici_id, fikir_id, agent, tur, baslik, metin) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(kid, fikirId, agent, tur, baslik.trim().slice(0, 200), metin.trim());
}
