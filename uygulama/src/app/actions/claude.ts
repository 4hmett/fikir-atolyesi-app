"use server";

import { revalidatePath } from "next/cache";
import { girisGerekli } from "@/lib/auth";
import { ayarYaz, fikirGetir } from "@/lib/fikirler";
import { klasorCoz } from "@/lib/ciktilar";
import {
  CLAUDE_MODELLERI,
  claudeBaslat,
  claudeDurdur,
  konusmaGetir,
  ucretKilidi,
  ucretKilidiKaldir,
  type BaslatmaSonucu,
  type FikirBaglami,
} from "@/lib/claude-gorev";
import type { FormDurumu } from "./auth";
import { baslatmaMesaji } from "@/lib/baslatma-mesaji";

const mesaj = (s: BaslatmaSonucu): FormDurumu => baslatmaMesaji(s);

/** "Bekleyen işleri yap" düğmesi. */
export async function bekleyenIsleriYap(_: FormDurumu, _form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const s = claudeBaslat(k.id, "isler", null, "sen");
  revalidatePath("/", "layout");
  return mesaj(s);
}

/** Panelden yazılan serbest görev. Alan: `komut`. */
export async function claudeyaGorevVer(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const komut = String(form.get("komut") ?? "").trim();
  if (komut.length < 3) return { hata: "Claude'a ne yapmasını istediğini yaz.", degerler: { komut } };
  if (komut.length > 2000) return { hata: "Görev en fazla 2000 karakter olabilir.", degerler: { komut } };
  const s = claudeBaslat(k.id, "serbest", komut, "sen");
  revalidatePath("/", "layout");
  // Başladıysa konuşma sayfasına geçilsin diye id döner.
  return s.durum === "basladi" ? { tamam: "Gönderildi.", degerler: { id: String(s.id) } } : { ...mesaj(s), degerler: { komut } };
}

/** Bir konuşmaya yanıt: Claude aynı oturumdan, önceki her şeyi hatırlayarak devam eder. Alanlar: `konusma_id`, `komut`. */
export async function claudeyaYanitVer(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const komut = String(form.get("komut") ?? "").trim();
  const kokId = Number(form.get("konusma_id"));
  if (komut.length < 1) return { hata: "Bir yanıt yaz.", degerler: { komut } };
  if (komut.length > 4000) return { hata: "Yanıt en fazla 4000 karakter olabilir.", degerler: { komut } };
  const mesajlar = konusmaGetir(k.id, kokId);
  if (!mesajlar.length) return { hata: "Konuşma bulunamadı.", degerler: { komut } };
  const oturum = [...mesajlar].reverse().find((m) => m.oturum_id)?.oturum_id;
  if (!oturum)
    return { hata: "Bu konuşma devam ettirilemiyor (oturum bilgisi yok). Yeni bir görev olarak gönder.", degerler: { komut } };
  // Konuşma hangi türdeyse (fikir sohbeti, proje) o şekilde sürsün.
  const kok = mesajlar[0];
  const tur = kok.tur === "isler" ? "serbest" : kok.tur;
  let fikir: FikirBaglami | undefined;
  if (tur === "fikir" || tur === "proje") {
    const f = kok.fikir_id ? fikirGetir(k.id, kok.fikir_id) : null;
    if (!f) return { hata: "Bu konuşmanın fikri silinmiş.", degerler: { komut } };
    const klasor = klasorCoz(f.klasor_yolu);
    if (tur === "proje" && !klasor)
      return { hata: "Projenin klasörü bulunamadı. Fikir Ayarları’nda klasör yolunu kontrol et.", degerler: { komut } };
    fikir = { id: f.id, baslik: f.baslik, klasor };
  }
  const s = claudeBaslat(k.id, tur, komut, "sen", { konusmaId: kokId, oturumId: oturum }, fikir);
  revalidatePath("/", "layout");
  return s.durum === "basladi" ? { tamam: "Gönderildi." } : { ...mesaj(s), degerler: { komut } };
}

export async function claudeyiDurdur(_form: FormData): Promise<void> {
  const k = await girisGerekli();
  claudeDurdur(k.id);
  revalidatePath("/", "layout");
}

/** Ayarlar: otomatik çalıştırma ve model. */
export async function claudeAyariKaydet(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const model = String(form.get("claude_modeli") ?? "sonnet");
  if (!CLAUDE_MODELLERI.some((m) => m.id === model)) return { hata: "Seçilen model tanınmıyor." };
  ayarYaz(k.id, "claude_modeli", model);
  const otomatik = form.get("claude_otomatik") === "1";
  if (otomatik && ucretKilidi(k.id)) {
    ayarYaz(k.id, "claude_otomatik", "0");
    revalidatePath("/", "layout");
    return { hata: "Ücret kilidi açıkken otomatik çalıştırma açılamaz. Önce kilidin nedenini gider." };
  }
  ayarYaz(k.id, "claude_otomatik", otomatik ? "1" : "0");
  if (otomatik) ayarYaz(k.id, "claude_otomatik_neden", "");
  revalidatePath("/", "layout");
  return { tamam: "Kaydedildi." };
}

/**
 * Ayarlar: ücret kilidini kaldırır. Ayar dosyalarında hâlâ API anahtarı ayarı varsa kaldırmaz.
 * (Claude yine her başlangıçta abonelikle çalıştığını doğrulamak zorunda; doğrulanmazsa kilit geri gelir.)
 */
export async function claudeKilidiniKaldir(_: FormDurumu, _form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const riskli = ucretKilidiKaldir(k.id);
  if (riskli) return { hata: `Kilit kaldırılmadı: ${riskli}. Önce bu ayarı Claude Code ayarlarından kaldır.` };
  revalidatePath("/", "layout");
  return { tamam: "Kilit kaldırıldı. Claude yine yalnızca aboneliğinle çalışabilir." };
}
