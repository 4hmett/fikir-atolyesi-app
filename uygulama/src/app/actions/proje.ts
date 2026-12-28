"use server";

import { revalidatePath } from "next/cache";
import { girisGerekli } from "@/lib/auth";
import { fikirGetir } from "@/lib/fikirler";
import { klasorCoz } from "@/lib/ciktilar";
import { claudeBaslat, projeKonusmasi, type BaslatmaSonucu } from "@/lib/claude-gorev";
import { projeKlasoruHazirla } from "@/lib/proje";
import { githubaGonder } from "@/lib/github";
import type { FormDurumu } from "./auth";

function baslatmaHatasi(s: BaslatmaSonucu): string {
  switch (s.durum) {
    case "zaten-calisiyor":
      return "Claude şu an başka bir işte. Bitmesini bekle ya da İş Sırası’ndan durdur.";
    case "claude-yok":
      return "Bu bilgisayarda Claude Code bulunamadı. Claude masaüstü uygulamasının kurulu olduğundan emin ol.";
    case "ucret-riski":
      return `${s.neden} Ayarlar → Claude Bağlantısı'ndan kontrol et.`;
    default:
      return "Claude başlatılamadı.";
  }
}

async function fikirAl(form: FormData) {
  const k = await girisGerekli();
  const id = Number(form.get("fikir_id"));
  const f = Number.isInteger(id) ? fikirGetir(k.id, id) : null;
  return { k, f };
}

/**
 * Fikre özel sohbette yeni konuşma başlatır. Alanlar: `fikir_id`, `komut`.
 * Başarılıysa `degerler.id` yeni konuşmanın id'sidir (sayfa oraya geçer).
 */
export async function fikirSohbetiBaslat(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const { k, f } = await fikirAl(form);
  const komut = String(form.get("komut") ?? "").trim();
  if (!f) return { hata: "Fikir bulunamadı.", degerler: { komut } };
  if (komut.length < 1) return { hata: "Bir mesaj yaz.", degerler: { komut } };
  if (komut.length > 4000) return { hata: "Mesaj en fazla 4000 karakter olabilir.", degerler: { komut } };
  const s = claudeBaslat(k.id, "fikir", komut, "sen", undefined, {
    id: f.id,
    baslik: f.baslik,
    klasor: klasorCoz(f.klasor_yolu),
  });
  revalidatePath(`/fikirler/${f.id}`, "layout");
  return s.durum === "basladi"
    ? { tamam: "Gönderildi.", degerler: { id: String(s.id) } }
    : { hata: baslatmaHatasi(s), degerler: { komut } };
}

/**
 * "Projeye başla": proje klasörünü hazırlar (yoksa Masaüstü\PROJELER altında açar) ve Claude'u
 * soru → plan → prototip → geliştirme akışıyla başlatır. Zaten başlamışsa o konuşmaya yönlendirir.
 */
export async function projeyeBasla(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const { k, f } = await fikirAl(form);
  if (!f) return { hata: "Fikir bulunamadı." };
  const mevcut = projeKonusmasi(k.id, f.id);
  if (mevcut) return { tamam: "Proje zaten başladı.", degerler: { id: String(mevcut.id) } };
  const hazir = projeKlasoruHazirla(f);
  if ("hata" in hazir) return { hata: hazir.hata };
  const not = String(form.get("komut") ?? "").trim().slice(0, 2000);
  const komut = not ? `Projeye başla. Ek bilgi: ${not}` : "Projeye başla.";
  const s = claudeBaslat(k.id, "proje", komut, "sen", undefined, { id: f.id, baslik: f.baslik, klasor: hazir.klasor });
  if (s.durum === "basladi") {
    const { db } = await import("@/lib/db");
    db.prepare("UPDATE fikirler SET proje_asama = 'sorular' WHERE id = ?").run(f.id);
  }
  revalidatePath("/", "layout");
  return s.durum === "basladi"
    ? { tamam: "Proje başladı.", degerler: { id: String(s.id) } }
    : { hata: baslatmaHatasi(s) };
}

/** "GitHub'a gönder" / "GitHub'ı güncelle". Alan: `fikir_id`. */
export async function githubGonder(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const { f } = await fikirAl(form);
  if (!f) return { hata: "Fikir bulunamadı." };
  const klasor = klasorCoz(f.klasor_yolu);
  if (!klasor) return { hata: "Önce fikre bir proje klasörü bağla (Fikir Ayarları) ya da “Projeye başla” ile oluştur." };
  try {
    const r = await githubaGonder(f, klasor);
    revalidatePath(`/fikirler/${f.id}`, "layout");
    return "hata" in r ? { hata: r.hata } : { tamam: r.tamam };
  } catch (e) {
    return { hata: `GitHub'a gönderilemedi: ${e instanceof Error ? e.message : String(e)}` };
  }
}
