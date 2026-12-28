"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { girisGerekli } from "@/lib/auth";
import { agentBul } from "@/lib/agent-tanimlari";
import { kaydet } from "@/lib/fikirler";
import { oneriGetir } from "@/lib/zeka";
import { isIptalEt, isTuruAd, isiHemenBaslat, turIsiniHemenBaslat } from "@/lib/is-kuyrugu";
import { baslatmaMesaji } from "@/lib/baslatma-mesaji";
import type { FormDurumu } from "./auth";
import { arastirmaBaslat as pazarArastirmasiBaslat } from "@/lib/agentler/pazar";
import { fikirOnerisi } from "@/lib/agentler/kontrol";
import { sistemOnerisi } from "@/lib/agentler/sistem";

function yenile(fikirId?: number | null) {
  revalidatePath("/", "layout");
  if (fikirId) revalidatePath(`/fikirler/${fikirId}`);
}

export async function arastirmaBaslat(form: FormData): Promise<void> {
  const k = await girisGerekli();
  const fikirId = Number(form.get("fikir_id"));
  if (!Number.isInteger(fikirId)) return;
  // İş sıraya eklenir ve Claude boştaysa hemen başlatılır (aboneliğinle, ücretsiz).
  // Claude başka bir işteyse iş sırada bekler.
  const s = pazarArastirmasiBaslat(k.id, fikirId, "sen");
  if (s.durum === "bulunamadi") return;
  const b = isiHemenBaslat(k.id, s.isId);
  if (b.durum === "basladi") kaydet(fikirId, "Pazar araştırmasını başlattı");
  else if (s.durum === "siraya-eklendi") kaydet(fikirId, "Pazar araştırması sıraya eklendi");
  yenile(fikirId);
}

export async function oneriKabul(form: FormData): Promise<void> {
  const k = await girisGerekli();
  const o = oneriGetir(k.id, Number(form.get("oneri_id")));
  if (!o || o.durum !== "bekliyor") return;
  db.prepare("UPDATE oneriler SET durum = 'kabul' WHERE id = ? AND kullanici_id = ?").run(o.id, k.id);
  if (o.fikir_id) {
    const agentAd = agentBul(o.agent)?.ad ?? o.agent;
    if (o.tur === "adim") {
      const r = db
        .prepare("SELECT COALESCE(MAX(sira), 0) + 1 AS s FROM adimlar WHERE fikir_id = ?")
        .get(o.fikir_id) as { s: number };
      db.prepare("INSERT INTO adimlar (fikir_id, metin, sira, kaynak) VALUES (?, ?, ?, ?)").run(
        o.fikir_id,
        o.baslik,
        r.s,
        o.agent,
      );
      kaydet(o.fikir_id, `${agentAd} agent'ının önerdiği “${o.baslik}” adımını plana ekledi`);
    } else {
      kaydet(o.fikir_id, `${agentAd} agent'ının önerisini kabul etti: “${o.baslik}”`);
    }
  }
  yenile(o.fikir_id);
}

export async function oneriReddet(form: FormData): Promise<void> {
  const k = await girisGerekli();
  const o = oneriGetir(k.id, Number(form.get("oneri_id")));
  if (!o || o.durum !== "bekliyor") return;
  db.prepare("UPDATE oneriler SET durum = 'red' WHERE id = ? AND kullanici_id = ?").run(o.id, k.id);
  if (o.fikir_id) {
    const agentAd = agentBul(o.agent)?.ad ?? o.agent;
    kaydet(o.fikir_id, `${agentAd} agent'ının önerisini reddetti: “${o.baslik}”`);
  }
  yenile(o.fikir_id);
}

export async function sistemOnerisiIste(): Promise<void> {
  const k = await girisGerekli();
  sistemOnerisi(k.id); // sıraya ekler (fikre bağlı olmadığı için geçmiş kaydı yok)
  turIsiniHemenBaslat(k.id, "sistem_onerisi", null); // Claude boştaysa hemen başlar
  yenile();
}

export async function fikirOnerisiIste(form: FormData): Promise<void> {
  const k = await girisGerekli();
  const fikirId = Number(form.get("fikir_id"));
  if (!Number.isInteger(fikirId)) return;
  const s = fikirOnerisi(k.id, fikirId);
  if (s === "bulunamadi") return;
  const b = turIsiniHemenBaslat(k.id, "fikir_onerisi", fikirId);
  if (b.durum === "basladi") kaydet(fikirId, "Öneri hazırlamayı başlattı");
  else if (s === "siraya-eklendi") kaydet(fikirId, "Öneri hazırlama işi sıraya eklendi");
  yenile(fikirId);
}

/** Sıradaki (bekliyor/alindi) bir işi iptal eder. Alan: `is_id`. Kullanıcıya ait değilse sessizce döner. */
export async function isIptal(form: FormData): Promise<void> {
  const k = await girisGerekli();
  const isId = Number(form.get("is_id"));
  if (!Number.isInteger(isId)) return;
  const r = isIptalEt(k.id, isId);
  if (!r) return;
  if (r.fikirId) kaydet(r.fikirId, `${isTuruAd(r.tur)} işini iptal etti`);
  yenile(r.fikirId);
}

/** Sıradaki bir işi hemen Claude'a verir ("Şimdi çalıştır"). Alan: `is_id`. */
export async function isiCalistir(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const isId = Number(form.get("is_id"));
  if (!Number.isInteger(isId)) return { hata: "İş bulunamadı." };
  const s = isiHemenBaslat(k.id, isId);
  const r = db.prepare("SELECT fikir_id, tur FROM is_kuyrugu WHERE id = ? AND kullanici_id = ?").get(isId, k.id) as
    | { fikir_id: number | null; tur: Parameters<typeof isTuruAd>[0] }
    | undefined;
  if (s.durum === "basladi" && r?.fikir_id) kaydet(r.fikir_id, `${isTuruAd(r.tur)} işini başlattı`);
  yenile(r?.fikir_id);
  return s.durum === "basladi" ? { tamam: "Claude işe başladı." } : baslatmaMesaji(s);
}
