import "server-only";
import { db } from "./db";
import { IS_TURU_AD, isKuyrugunaEkle } from "../../mcp/sema.mjs";
import type { IsTuru } from "./zeka";
import { claudeBaslat, type BaslatmaSonucu } from "./claude-gorev";

export type IsTetikleyen = "sen" | "kontrol" | "zamanlayici";
export type SiraSonucu = { isId: number; yeni: boolean };

/** İş türünün okunur adı ("Pazar araştırması" vb.). */
export const isTuruAd = (tur: IsTuru): string => IS_TURU_AD[tur];

/**
 * İşi sıraya ekler (ücretli API kapalıyken). Aynı (kullanıcı, tür, fikir) için açık iş varsa
 * yenisini eklemez; `yeni: false` döner. Fikir sahipliğini çağıran kontrol eder.
 */
export function isEkle(kid: number, tur: IsTuru, fikirId: number | null, tetikleyen: IsTetikleyen): SiraSonucu {
  const r = isKuyrugunaEkle(db, kid, tur, fikirId, tetikleyen);
  return { isId: r.id, yeni: r.yeni };
}

/** Açık (bekliyor/alindi) bir işi iptal eder. Kullanıcıya ait değilse ya da kapalıysa null döner. */
export function isIptalEt(kid: number, isId: number): { fikirId: number | null; tur: IsTuru } | null {
  const r = db
    .prepare(
      "SELECT fikir_id, tur FROM is_kuyrugu WHERE id = ? AND kullanici_id = ? AND durum IN ('bekliyor', 'alindi')",
    )
    .get(isId, kid) as { fikir_id: number | null; tur: IsTuru } | undefined;
  if (!r) return null;
  db.prepare(
    "UPDATE is_kuyrugu SET durum = 'iptal', bitis = datetime('now'), sonuc = 'Kullanıcı iptal etti.' WHERE id = ? AND kullanici_id = ?",
  ).run(isId, kid);
  return { fikirId: r.fikir_id, tur: r.tur };
}

/**
 * Açık bir işi hemen Claude'a verir ("Şimdi çalıştır"): Claude arka planda aboneliğinle çalışır
 * ve yalnızca bu işi yapar. Claude başka bir işteyse ya da başlatılamazsa iş sırada kalır.
 */
export function isiHemenBaslat(kid: number, isId: number): BaslatmaSonucu {
  return claudeBaslat(kid, "isler", null, "sen", undefined, undefined, isId);
}

/** (tür, fikir) için açık işi bulup hemen başlatır; açık iş yoksa "is-yok". */
export function turIsiniHemenBaslat(kid: number, tur: IsTuru, fikirId: number | null): BaslatmaSonucu {
  const r = (
    fikirId == null
      ? db
          .prepare(
            "SELECT id FROM is_kuyrugu WHERE kullanici_id = ? AND tur = ? AND fikir_id IS NULL AND durum IN ('bekliyor','alindi') ORDER BY id DESC LIMIT 1",
          )
          .get(kid, tur)
      : db
          .prepare(
            "SELECT id FROM is_kuyrugu WHERE kullanici_id = ? AND tur = ? AND fikir_id = ? AND durum IN ('bekliyor','alindi') ORDER BY id DESC LIMIT 1",
          )
          .get(kid, tur, fikirId)
  ) as { id: number } | undefined;
  return r ? isiHemenBaslat(kid, r.id) : { durum: "is-yok" };
}
