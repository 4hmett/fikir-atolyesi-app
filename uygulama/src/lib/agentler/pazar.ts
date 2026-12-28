import "server-only";
import { isEkle } from "../is-kuyrugu";
import { fikirSahibi } from "./ortak";

export type Tetikleyen = "sen" | "kontrol" | "zamanlayici";
export type BaslatmaSonucu =
  /** İş sıraya eklendi (Claude oturumu aboneliğinle, MCP üzerinden yapacak). */
  | { durum: "siraya-eklendi"; isId: number }
  /** Bu fikir için açık bir araştırma işi zaten sırada. */
  | { durum: "zaten-sirada"; isId: number }
  | { durum: "bulunamadi" };

/**
 * Fikir için pazar araştırması işini sıraya ekler (tekrar engelli). Araştırmayı Claude oturumu
 * aboneliğinle yapar ve sonucu MCP `arastirma_kaydet` ile yazar. Sistemde ücretli API yoktur.
 */
export function arastirmaBaslat(kid: number, fikirId: number, tetikleyen: Tetikleyen): BaslatmaSonucu {
  if (!fikirSahibi(kid, fikirId)) return { durum: "bulunamadi" };
  const s = isEkle(kid, "arastirma", fikirId, tetikleyen);
  return s.yeni ? { durum: "siraya-eklendi", isId: s.isId } : { durum: "zaten-sirada", isId: s.isId };
}
