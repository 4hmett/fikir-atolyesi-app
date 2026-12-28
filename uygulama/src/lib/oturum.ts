import "server-only";
import { db } from "./db";
import { ayarGetir } from "./fikirler";
import { ALINDI_ZAMAN_ASIMI } from "../../mcp/sema.mjs";

/**
 * Hareketsizlikte otomatik çıkış.
 * Süre boyunca ne kullanıcı panelde bir şey yaptıysa ne de arka planda bir iş çalıştıysa oturum kapanır.
 * Arka planda iş sürerken (Claude, araştırma, agent, MCP ile çalışan bir Claude oturumu) süre işlemez.
 */

export const OTURUM_SURELERI = [
  { dk: 0, ad: "Kapalı" },
  { dk: 5, ad: "5 dakika" },
  { dk: 15, ad: "15 dakika" },
  { dk: 30, ad: "30 dakika" },
  { dk: 60, ad: "1 saat" },
] as const;

export const VARSAYILAN_SURE_DK = 15;

/** Kullanıcının seçtiği hareketsizlik süresi (dakika); 0 = kapalı. */
export function hareketsizlikSuresiDk(kid: number): number {
  const dk = Number(ayarGetir(kid, "oturum_zaman_asimi", String(VARSAYILAN_SURE_DK)));
  return OTURUM_SURELERI.some((s) => s.dk === dk) ? dk : VARSAYILAN_SURE_DK;
}

/** Arka planda bu kullanıcı için çalışan bir iş var mı? */
export function arkaPlanMesgul(kid: number): boolean {
  const r = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM claude_gorevleri WHERE kullanici_id = ? AND durum = 'calisiyor') +
         (SELECT COUNT(*) FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id
            WHERE f.kullanici_id = ? AND a.durum = 'calisiyor') +
         (SELECT COUNT(*) FROM agent_calismalari WHERE kullanici_id = ? AND durum = 'calisiyor') +
         (SELECT COUNT(*) FROM is_kuyrugu WHERE kullanici_id = ? AND durum = 'alindi'
            AND alinma >= datetime('now', '${ALINDI_ZAMAN_ASIMI}')) +
         (SELECT COUNT(*) FROM ayarlar WHERE kullanici_id = ? AND anahtar = 'mcp_son_erisim'
            AND deger > datetime('now', '-3 minutes')) AS n`,
    )
    .get(kid, kid, kid, kid, kid) as { n: number };
  return r.n > 0;
}

export type OturumKaydi = { token: string; kullanici_id: number; son_etkinlik: string | null };

export function etkinlikYaz(token: string) {
  db.prepare("UPDATE oturumlar SET son_etkinlik = ? WHERE token = ?").run(new Date().toISOString(), token);
}

/**
 * Oturumun hareketsizlik durumu. Arka plan meşgulse etkinlik sayılır ve süre baştan başlar.
 * Süre dolmuşsa oturum silinir ve `kapandi: true` döner.
 */
export function hareketsizlikKontrol(o: OturumKaydi): { kapandi: boolean; kalanSn: number | null; mesgul: boolean } {
  const dk = hareketsizlikSuresiDk(o.kullanici_id);
  const mesgul = arkaPlanMesgul(o.kullanici_id);
  // Süre kapalıyken de zaman damgası güncel tutulur: sonradan açılınca eski girişe göre hemen çıkış yapılmasın.
  if (!o.son_etkinlik || mesgul || dk === 0) etkinlikYaz(o.token);
  if (dk === 0) return { kapandi: false, kalanSn: null, mesgul };
  const son = !o.son_etkinlik || mesgul ? Date.now() : Date.parse(o.son_etkinlik);
  const kalanSn = Math.round((son + dk * 60_000 - Date.now()) / 1000);
  if (kalanSn <= 0) {
    // Satır silinmez, kapandı diye işaretlenir: sonraki istekler de nedenini bilsin ("hareketsizlikten çıkış yapıldı").
    db.prepare("UPDATE oturumlar SET kapanma_nedeni = 'hareketsiz', bitis = ? WHERE token = ?").run(
      new Date().toISOString(),
      o.token,
    );
    return { kapandi: true, kalanSn: 0, mesgul };
  }
  return { kapandi: false, kalanSn, mesgul };
}
