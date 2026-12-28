import "server-only";
import { isEkle } from "../is-kuyrugu";

export type SistemBaslatmaSonucu = "siraya-eklendi" | "zaten-sirada";

/**
 * Sistem iyileştirme önerisi işini sıraya ekler; işi Claude oturumu (aboneliğinle, MCP) yapar.
 * Sistemde ücretli API yoktur.
 */
export function sistemOnerisi(kid: number, tetikleyen: "sen" | "kontrol" | "zamanlayici" = "sen"): SistemBaslatmaSonucu {
  return isEkle(kid, "sistem_onerisi", null, tetikleyen).yeni ? "siraya-eklendi" : "zaten-sirada";
}
