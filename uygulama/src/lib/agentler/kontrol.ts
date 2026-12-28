import "server-only";
import { db } from "../db";
import { ayarGetir, kaydet } from "../fikirler";
import { isEkle } from "../is-kuyrugu";
import { anlikCalisma, fikirSahibi } from "./ortak";
import { arastirmaBaslat } from "./pazar";

// ---------------------------------------------------------------------------
// Yeni fikir: hangi agent çalışacak?
// ---------------------------------------------------------------------------

/**
 * Yeni fikir kaydedildikten sonra çağrılır: pazar araştırmasını iş sırasına ekler
 * (Claude oturumu aboneliğinle, MCP üzerinden yapar; sistemde ücretli API yoktur).
 */
export function yeniFikir(kid: number, fikirId: number): void {
  try {
    const s = isEkle(kid, "arastirma", fikirId, "kontrol");
    if (s.yeni) {
      anlikCalisma(
        kid,
        "kontrol",
        fikirId,
        "Yeni fikir için pazar araştırmasını iş sırasına ekledi; Claude oturumu MCP üzerinden yapacak.",
      );
      kaydet(fikirId, "Pazar araştırması sıraya eklendi", "kontrol");
    }
  } catch (e) {
    console.error("[agent:kontrol] yeniFikir", e instanceof Error ? e.message : e);
  }
}

// ---------------------------------------------------------------------------
// Fikre özel sıradaki adım / karar önerileri
// ---------------------------------------------------------------------------

export type OneriBaslatmaSonucu = "bulunamadi" | "siraya-eklendi" | "zaten-sirada";

/** Fikir için öneri hazırlama işini sıraya ekler (Claude oturumu MCP ile yapar). */
export function fikirOnerisi(kid: number, fikirId: number): OneriBaslatmaSonucu {
  if (!fikirSahibi(kid, fikirId)) return "bulunamadi";
  return isEkle(kid, "fikir_onerisi", fikirId, "sen").yeni ? "siraya-eklendi" : "zaten-sirada";
}

// ---------------------------------------------------------------------------
// Zamanlayıcı: Ayarlar'daki sıklığa göre araştırmaları yeniler
// ---------------------------------------------------------------------------

const SAAT_MS = 3600_000;
const GUN_MS = 86_400_000;
const TIK_BASINA_EN_FAZLA = 3;
/** Zamanlayıcının takip ettiği durumlar (tamam, iptal ve bekle dışarıda). */
const TAKIP_DURUMLARI = ["fikir", "deger", "aktif"] as const;

/** SQLite "YYYY-MM-DD HH:MM:SS" (UTC) → ms. */
const sqlZaman = (s: string) => new Date(s.replace(" ", "T") + (s.endsWith("Z") ? "" : "Z")).getTime();

/** Bugünkü planlı zaman (sunucunun yerel saatine göre, "HH:MM"; geçersizse 09:00). */
function bugunkuSlot(saat: string, simdi: Date): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(saat.trim());
  const t = new Date(simdi);
  t.setHours(m ? Number(m[1]) : 9, m ? Number(m[2]) : 0, 0, 0);
  return t.getTime();
}

/**
 * Bu fikrin araştırması şimdi yenilenmeli mi.
 * - saatlik: son araştırmadan en az 1 saat geçmiş olmalı.
 * - günlük: bugünkü saat geçmiş ve son araştırma bu saatten önce olmalı.
 * - haftalık: günlük koşulu + son araştırmadan en az 6 gün geçmiş olmalı.
 * Hiç araştırma yoksa son = -∞ kabul edilir.
 */
function zamaniGeldi(siklik: string, slot: number, son: number | null, simdi: number): boolean {
  const sonT = son ?? Number.NEGATIVE_INFINITY;
  if (siklik === "saatlik") return simdi - sonT >= SAAT_MS;
  if (siklik !== "gunluk" && siklik !== "haftalik") return false;
  if (simdi < slot || sonT >= slot) return false;
  if (siklik === "haftalik" && simdi - sonT < 6 * GUN_MS) return false;
  return true;
}

declare global {
  var __fikirZamanlayiciCalisiyor: boolean | undefined;
}

/** Dakikada bir çağrılır. Zamanı gelen ham/değerlendirilen/aktif fikirlerin araştırmasını başlatır. */
export function zamanlayici(): void {
  if (globalThis.__fikirZamanlayiciCalisiyor) return;
  globalThis.__fikirZamanlayiciCalisiyor = true;
  try {
    const simdi = new Date();
    const kullanicilar = db.prepare("SELECT id FROM kullanicilar").all() as { id: number }[];
    for (const { id: kid } of kullanicilar) {
      const siklik = ayarGetir(kid, "arastirma_sikligi", "gunluk");
      if (!["saatlik", "gunluk", "haftalik"].includes(siklik)) continue; // "elle"
      const slot = bugunkuSlot(ayarGetir(kid, "arastirma_saati", "09:00"), simdi);

      const fikirler = db
        .prepare(
          // son: son araştırma ya da son açılan araştırma işi (hangisi daha yeniyse).
          // calisan: çalışan araştırma ya da sıradaki/alınmış açık araştırma işi.
          `SELECT f.id,
             NULLIF(MAX(
               COALESCE((SELECT MAX(a.baslangic) FROM arastirmalar a WHERE a.fikir_id = f.id), ''),
               COALESCE((SELECT MAX(k.olusturma) FROM is_kuyrugu k WHERE k.fikir_id = f.id AND k.tur = 'arastirma'), '')
             ), '') AS son,
             (SELECT COUNT(*) FROM arastirmalar a WHERE a.fikir_id = f.id AND a.durum IN ('bekliyor','calisiyor')) +
             (SELECT COUNT(*) FROM is_kuyrugu k WHERE k.fikir_id = f.id AND k.tur = 'arastirma' AND k.durum IN ('bekliyor','alindi')) AS calisan
           FROM fikirler f
           WHERE f.kullanici_id = ? AND f.durum IN (${TAKIP_DURUMLARI.map(() => "?").join(", ")})
           ORDER BY son IS NOT NULL, son`,
        )
        .all(kid, ...TAKIP_DURUMLARI) as { id: number; son: string | null; calisan: number }[];

      const baslayan: number[] = [];
      for (const f of fikirler) {
        if (baslayan.length >= TIK_BASINA_EN_FAZLA) break;
        if (f.calisan) continue;
        if (!zamaniGeldi(siklik, slot, f.son ? sqlZaman(f.son) : null, simdi.getTime())) continue;
        const s = arastirmaBaslat(kid, f.id, "zamanlayici");
        if (s.durum === "siraya-eklendi") baslayan.push(f.id);
      }
      if (baslayan.length) {
        anlikCalisma(
          kid,
          "kontrol",
          null,
          `Zamanlanmış takip: ${baslayan.length} fikir için pazar araştırması iş sırasına eklendi.`,
        );
      }
    }
  } catch (e) {
    console.error("[zamanlayici]", e instanceof Error ? e.message : e);
  } finally {
    globalThis.__fikirZamanlayiciCalisiyor = false;
  }
}
