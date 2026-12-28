import "server-only";
import { db } from "./db";
import { AGENTLER, type AgentId } from "./agent-tanimlari";
import { ETKIN_DURUM_SQL } from "../../mcp/sema.mjs";
import { ayarGetir } from "./fikirler";

// ---------------------------------------------------------------------------
// Araştırmalar
// ---------------------------------------------------------------------------

export type ArastirmaDurumu = "bekliyor" | "calisiyor" | "tamam" | "hata";
export type PazarYeri = { ad: string; tur: string; neden: string; url?: string };
export type Rakip = { ad: string; url?: string; fiyat: string; fiyatModeli?: string; guclu?: string; zayif?: string };
export type Risk = { baslik: string; seviye: 1 | 2 | 3 | 4 | 5; aciklama: string };
export type Ozellik = { ad: string; neden: string; rakipler: string[]; oncelik: "sart" | "onemli" | "iyi" };
export type Kaynak = { baslik: string; url: string };
export type Arastirma = {
  id: number;
  fikir_id: number;
  fikir_baslik: string;
  durum: ArastirmaDurumu;
  tetikleyen: "sen" | "kontrol" | "zamanlayici";
  baslangic: string;
  bitis: string | null;
  ozet: string | null;
  risk_puani: number | null;
  pazar_yerleri: PazarYeri[];
  rakipler: Rakip[];
  riskler: Risk[];
  ozellikler: Ozellik[];
  kaynaklar: Kaynak[];
  hata: string | null;
};

type ArastirmaSatiri = Omit<Arastirma, "pazar_yerleri" | "rakipler" | "riskler" | "ozellikler" | "kaynaklar"> & {
  pazar_yerleri: string;
  rakipler: string;
  riskler: string;
  ozellikler: string;
  kaynaklar: string;
};

function jsonDizi<T>(s: string | null | undefined): T[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

function arastirmaCevir(r: ArastirmaSatiri): Arastirma {
  return {
    id: r.id,
    fikir_id: r.fikir_id,
    fikir_baslik: r.fikir_baslik,
    durum: r.durum,
    tetikleyen: r.tetikleyen,
    baslangic: r.baslangic,
    bitis: r.bitis,
    ozet: r.ozet,
    risk_puani: r.risk_puani,
    pazar_yerleri: jsonDizi<PazarYeri>(r.pazar_yerleri),
    rakipler: jsonDizi<Rakip>(r.rakipler),
    riskler: jsonDizi<Risk>(r.riskler),
    ozellikler: jsonDizi<Ozellik>(r.ozellikler),
    kaynaklar: jsonDizi<Kaynak>(r.kaynaklar),
    hata: r.hata,
  };
}

const ARASTIRMA_SECIM = `
  SELECT a.id, a.fikir_id, f.baslik AS fikir_baslik, a.durum, a.tetikleyen, a.baslangic, a.bitis,
         a.ozet, a.risk_puani, a.pazar_yerleri, a.rakipler, a.riskler, a.ozellikler, a.kaynaklar, a.hata
  FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id`;

export function arastirmalariGetir(kid: number): Arastirma[] {
  return (
    db.prepare(`${ARASTIRMA_SECIM} WHERE f.kullanici_id = ? ORDER BY a.id DESC`).all(kid) as ArastirmaSatiri[]
  ).map(arastirmaCevir);
}

export function arastirmaGetir(kid: number, id: number): Arastirma | null {
  const r = db.prepare(`${ARASTIRMA_SECIM} WHERE f.kullanici_id = ? AND a.id = ?`).get(kid, id) as
    | ArastirmaSatiri
    | undefined;
  return r ? arastirmaCevir(r) : null;
}

export function fikirArastirmalari(kid: number, fikirId: number): Arastirma[] {
  return (
    db
      .prepare(`${ARASTIRMA_SECIM} WHERE f.kullanici_id = ? AND a.fikir_id = ? ORDER BY a.id DESC`)
      .all(kid, fikirId) as ArastirmaSatiri[]
  ).map(arastirmaCevir);
}

/** Fikrin tamamlanmış son araştırması (agent'lar bağlam olarak kullanır). */
export function sonTamamArastirma(kid: number, fikirId: number): Arastirma | null {
  const r = db
    .prepare(
      `${ARASTIRMA_SECIM} WHERE f.kullanici_id = ? AND a.fikir_id = ? AND a.durum = 'tamam' ORDER BY a.id DESC LIMIT 1`,
    )
    .get(kid, fikirId) as ArastirmaSatiri | undefined;
  return r ? arastirmaCevir(r) : null;
}

// ---------------------------------------------------------------------------
// Öneriler
// ---------------------------------------------------------------------------

export type OneriDurumu = "bekliyor" | "kabul" | "red";
export type OneriTuru = "adim" | "karar" | "risk" | "firsat" | "sistem";
export type Oneri = {
  id: number;
  fikir_id: number | null;
  fikir_baslik: string | null;
  agent: AgentId;
  tur: OneriTuru;
  baslik: string;
  metin: string;
  durum: OneriDurumu;
  olusturma: string;
  /** Sistem önerisi Claude Code'da uygulandıysa zamanı. */
  uygulanma: string | null;
  uygulama_notu: string | null;
};

const ONERI_SECIM = `
  SELECT o.id, o.fikir_id, f.baslik AS fikir_baslik, o.agent, o.tur, o.baslik, o.metin, o.durum, o.olusturma,
         o.uygulanma, o.uygulama_notu
  FROM oneriler o LEFT JOIN fikirler f ON f.id = o.fikir_id`;

export function onerileriGetir(kid: number, durum?: OneriDurumu): Oneri[] {
  if (durum)
    return db
      .prepare(`${ONERI_SECIM} WHERE o.kullanici_id = ? AND o.durum = ? ORDER BY o.id DESC`)
      .all(kid, durum) as Oneri[];
  return db.prepare(`${ONERI_SECIM} WHERE o.kullanici_id = ? ORDER BY o.id DESC`).all(kid) as Oneri[];
}

export function oneriGetir(kid: number, id: number): Oneri | null {
  return (
    (db.prepare(`${ONERI_SECIM} WHERE o.kullanici_id = ? AND o.id = ?`).get(kid, id) as Oneri | undefined) ?? null
  );
}

export function bekleyenOneriSayisi(kid: number): number {
  const r = db
    .prepare("SELECT COUNT(*) AS n FROM oneriler WHERE kullanici_id = ? AND durum = 'bekliyor'")
    .get(kid) as { n: number };
  return r.n;
}

export function fikirOnerileri(kid: number, fikirId: number): Oneri[] {
  return db
    .prepare(`${ONERI_SECIM} WHERE o.kullanici_id = ? AND o.fikir_id = ? ORDER BY o.id DESC`)
    .all(kid, fikirId) as Oneri[];
}

// ---------------------------------------------------------------------------
// Agent çalışmaları
// ---------------------------------------------------------------------------

export type AgentCalismasi = {
  id: number;
  agent: AgentId;
  fikir_id: number | null;
  fikir_baslik: string | null;
  durum: "calisiyor" | "tamam" | "hata";
  baslangic: string;
  bitis: string | null;
  ozet: string | null;
  hata: string | null;
};

const CALISMA_SECIM = `
  SELECT c.id, c.agent, c.fikir_id, f.baslik AS fikir_baslik, c.durum, c.baslangic, c.bitis, c.ozet, c.hata
  FROM agent_calismalari c LEFT JOIN fikirler f ON f.id = c.fikir_id`;

export function agentCalismalari(kid: number, agent?: AgentId, limit = 50): AgentCalismasi[] {
  if (agent)
    return db
      .prepare(`${CALISMA_SECIM} WHERE c.kullanici_id = ? AND c.agent = ? ORDER BY c.id DESC LIMIT ?`)
      .all(kid, agent, limit) as AgentCalismasi[];
  return db
    .prepare(`${CALISMA_SECIM} WHERE c.kullanici_id = ? ORDER BY c.id DESC LIMIT ?`)
    .all(kid, limit) as AgentCalismasi[];
}

export type AgentOzeti = {
  agent: AgentId;
  calisiyor: boolean;
  son: AgentCalismasi | null;
  toplam: number;
  model: string;
};

export function agentOzetleri(kid: number): AgentOzeti[] {
  return AGENTLER.map((a) => {
    const son = agentCalismalari(kid, a.id, 1)[0] ?? null;
    const sayim = db
      .prepare(
        `SELECT COUNT(*) AS toplam, SUM(CASE WHEN durum = 'calisiyor' THEN 1 ELSE 0 END) AS calisan
         FROM agent_calismalari WHERE kullanici_id = ? AND agent = ?`,
      )
      .get(kid, a.id) as { toplam: number; calisan: number | null };
    return {
      agent: a.id,
      calisiyor: (sayim.calisan ?? 0) > 0,
      son,
      toplam: sayim.toplam,
      model: a.calismaYeri === "gelistirme" ? "Claude Code" : "Claude (abonelik)",
    };
  });
}

/**
 * Bir agent şu an çalışıyor mu.
 * `fikirId` verilmezse (undefined) herhangi bir iş; `null` ise fikre bağlı olmayan (genel) iş;
 * sayı ise o fikirdeki iş. Pazar agent'ı için o fikirde bekleyen/çalışan araştırma da sayılır.
 */
export function agentCalisiyorMu(kid: number, agent: AgentId, fikirId?: number | null): boolean {
  const kosul = fikirId === undefined ? "" : fikirId === null ? " AND fikir_id IS NULL" : " AND fikir_id = ?";
  const parametreler: (number | string)[] = [kid, agent];
  if (typeof fikirId === "number") parametreler.push(fikirId);
  const r = db
    .prepare(
      `SELECT 1 FROM agent_calismalari WHERE kullanici_id = ? AND agent = ? AND durum = 'calisiyor'${kosul} LIMIT 1`,
    )
    .get(...parametreler);
  if (r) return true;
  if (agent !== "pazar" || fikirId === null) return false;
  const a =
    fikirId === undefined
      ? db
          .prepare(
            `SELECT 1 FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id
             WHERE f.kullanici_id = ? AND a.durum IN ('bekliyor', 'calisiyor') LIMIT 1`,
          )
          .get(kid)
      : db
          .prepare(
            `SELECT 1 FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id
             WHERE f.kullanici_id = ? AND a.fikir_id = ? AND a.durum IN ('bekliyor', 'calisiyor') LIMIT 1`,
          )
          .get(kid, fikirId);
  return !!a;
}

/** Bu fikirde araştırma ya da herhangi bir agent işi çalışıyor mu. */
export function fikirdeCalisanVar(kid: number, fikirId: number): boolean {
  const r = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id
           WHERE f.kullanici_id = ? AND a.fikir_id = ? AND a.durum IN ('bekliyor', 'calisiyor')) +
         (SELECT COUNT(*) FROM agent_calismalari
           WHERE kullanici_id = ? AND fikir_id = ? AND durum = 'calisiyor') AS n`,
    )
    .get(kid, fikirId, kid, fikirId) as { n: number };
  return r.n > 0;
}

export function calisanVarMi(kid: number): boolean {
  const r = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM arastirmalar a JOIN fikirler f ON f.id = a.fikir_id
           WHERE f.kullanici_id = ? AND a.durum IN ('bekliyor', 'calisiyor')) +
         (SELECT COUNT(*) FROM agent_calismalari WHERE kullanici_id = ? AND durum = 'calisiyor') +
         (SELECT COUNT(*) FROM claude_gorevleri WHERE kullanici_id = ? AND durum = 'calisiyor') AS n`,
    )
    .get(kid, kid, kid) as { n: number };
  return r.n > 0;
}

// ---------------------------------------------------------------------------
// İş sırası (ücretli API kapalıyken agent işleri; Claude oturumları MCP ile alır)
// ---------------------------------------------------------------------------

export type IsTuru = "arastirma" | "fikir_onerisi" | "sistem_onerisi";
export type IsDurumu = "bekliyor" | "alindi" | "tamam" | "iptal";
export type Is = {
  id: number;
  agent: AgentId;
  tur: IsTuru;
  fikir_id: number | null;
  fikir_baslik: string | null;
  tetikleyen: string;
  /** 2 saatten uzun "alindi" kalan iş "bekliyor" olarak döner. */
  durum: IsDurumu;
  olusturma: string;
  bitis: string | null;
  sonuc: string | null;
};

const IS_SECIM = `
  SELECT k.id, k.agent, k.tur, k.fikir_id, f.baslik AS fikir_baslik, k.tetikleyen,
         ${ETKIN_DURUM_SQL} AS durum, k.olusturma, k.bitis, k.sonuc
  FROM is_kuyrugu k LEFT JOIN fikirler f ON f.id = k.fikir_id`;

/** Kullanıcının işleri, yeniden eskiye. `"acik"` = bekliyor + alindi. */
export function isleriGetir(kid: number, durum?: IsDurumu | "acik"): Is[] {
  if (!durum) return db.prepare(`${IS_SECIM} WHERE k.kullanici_id = ? ORDER BY k.id DESC`).all(kid) as Is[];
  if (durum === "acik")
    return db
      .prepare(`${IS_SECIM} WHERE k.kullanici_id = ? AND k.durum IN ('bekliyor', 'alindi') ORDER BY k.id DESC`)
      .all(kid) as Is[];
  // bekliyor/alindi ayrımı etkin duruma göre yapılır (zaman aşımına uğramış "alindi" = "bekliyor").
  return db
    .prepare(`SELECT * FROM (${IS_SECIM} WHERE k.kullanici_id = ?) WHERE durum = ? ORDER BY id DESC`)
    .all(kid, durum) as Is[];
}

export function isGetir(kid: number, id: number): Is | null {
  return (db.prepare(`${IS_SECIM} WHERE k.kullanici_id = ? AND k.id = ?`).get(kid, id) as Is | undefined) ?? null;
}

export function acikIsSayisi(kid: number): number {
  const r = db
    .prepare("SELECT COUNT(*) AS n FROM is_kuyrugu WHERE kullanici_id = ? AND durum IN ('bekliyor', 'alindi')")
    .get(kid) as { n: number };
  return r.n;
}

/** Bu fikirdeki açık (bekliyor/alindi) iş; `tur` verilirse yalnızca o türden. */
export function fikirdeAcikIs(kid: number, fikirId: number, tur?: IsTuru): Is | null {
  const r = tur
    ? db
        .prepare(
          `${IS_SECIM} WHERE k.kullanici_id = ? AND k.fikir_id = ? AND k.tur = ? AND k.durum IN ('bekliyor', 'alindi') ORDER BY k.id LIMIT 1`,
        )
        .get(kid, fikirId, tur)
    : db
        .prepare(
          `${IS_SECIM} WHERE k.kullanici_id = ? AND k.fikir_id = ? AND k.durum IN ('bekliyor', 'alindi') ORDER BY k.id LIMIT 1`,
        )
        .get(kid, fikirId);
  return (r as Is | undefined) ?? null;
}

/** MCP sunucusunun bu kullanıcı için son okuma/yazma zamanı (SQLite UTC "YYYY-MM-DD HH:MM:SS"). */
export function mcpDurumu(kid: number): { sonErisim: string | null } {
  return { sonErisim: ayarGetir(kid, "mcp_son_erisim", "") || null };
}
