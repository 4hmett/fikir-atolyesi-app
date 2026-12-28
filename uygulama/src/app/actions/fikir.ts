"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { girisGerekli } from "@/lib/auth";
import { durumBul, gecerliDurum } from "@/lib/durumlar";
import { ayarYaz, fikirGetir, kaydet } from "@/lib/fikirler";
import { yeniFikir } from "@/lib/agentler/kontrol";
import type { FormDurumu } from "./auth";

const metin = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Fikir bu kullanıcıya ait değilse ya da silinmişse null döner (eylem sessizce biter, sayfa çökmez). */
async function sahipKontrol(form: FormData) {
  const k = await girisGerekli();
  const id = Number(form.get("fikir_id"));
  const f = Number.isInteger(id) ? fikirGetir(k.id, id) : null;
  return f ? { k, f } : null;
}

function yenile(id?: number) {
  revalidatePath("/", "layout");
  if (id) revalidatePath(`/fikirler/${id}`);
}

export async function fikirOlustur(form: FormData) {
  const k = await girisGerekli();
  const baslik = metin(form, "baslik");
  if (!baslik) return;
  const r = db
    .prepare(
      "INSERT INTO fikirler (kullanici_id, baslik, aciklama, etiketler, klasor_yolu) VALUES (?, ?, ?, ?, ?)",
    )
    .run(k.id, baslik, metin(form, "aciklama"), metin(form, "etiketler"), metin(form, "klasor_yolu") || null);
  const id = Number(r.lastInsertRowid);
  kaydet(id, "Fikri ekledi");
  // Kontrol agent'ı karar verir: ücretli API kapalıysa araştırma iş sırasına eklenir; açıksa arka planda başlar.
  yeniFikir(k.id, id);
  yenile();
  redirect(`/fikirler/${id}`);
}

export async function fikirBilgileriniGuncelle(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const baslik = metin(form, "baslik") || f.baslik;
  db.prepare(
    "UPDATE fikirler SET baslik = ?, aciklama = ?, etiketler = ?, klasor_yolu = ? WHERE id = ?",
  ).run(baslik, metin(form, "aciklama"), metin(form, "etiketler"), metin(form, "klasor_yolu") || null, f.id);
  kaydet(f.id, "Fikir bilgilerini düzenledi");
  yenile(f.id);
}

export async function durumDegistir(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const yeni = metin(form, "durum");
  if (!gecerliDurum(yeni)) return;
  const neden = metin(form, "iptal_nedeni");
  if (yeni === f.durum && yeni === "iptal") {
    db.prepare("UPDATE fikirler SET iptal_nedeni = ? WHERE id = ?").run(neden || null, f.id);
    kaydet(f.id, "İptal nedenini güncelledi");
  } else if (yeni !== f.durum) {
    db.prepare("UPDATE fikirler SET durum = ?, iptal_nedeni = ? WHERE id = ?").run(
      yeni,
      yeni === "iptal" ? neden || null : null,
      f.id,
    );
    kaydet(
      f.id,
      `Durumu ${durumBul(f.durum).ad} → ${durumBul(yeni).ad} yaptı${yeni === "iptal" && neden ? `. Neden: ${neden}` : ""}`,
    );
  }
  yenile(f.id);
}

export async function ilerlemeAyarla(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const otomatik = form.get("otomatik") === "1";
  if (otomatik) {
    db.prepare("UPDATE fikirler SET ilerleme_manuel = NULL WHERE id = ?").run(f.id);
    kaydet(f.id, "İlerlemeyi adımlardan hesaplanacak şekilde ayarladı");
  } else {
    const deger = Math.max(0, Math.min(100, Math.round(Number(form.get("ilerleme")))));
    if (Number.isNaN(deger)) return;
    db.prepare("UPDATE fikirler SET ilerleme_manuel = ? WHERE id = ?").run(deger, f.id);
    kaydet(f.id, `İlerlemeyi elle %${deger} yaptı`);
  }
  yenile(f.id);
}

export async function adimEkle(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const m = metin(form, "metin");
  if (!m) return;
  const r = db.prepare("SELECT COALESCE(MAX(sira), 0) + 1 AS s FROM adimlar WHERE fikir_id = ?").get(f.id) as {
    s: number;
  };
  db.prepare("INSERT INTO adimlar (fikir_id, metin, sira) VALUES (?, ?, ?)").run(f.id, m, r.s);
  kaydet(f.id, `“${m}” adımını ekledi`);
  yenile(f.id);
}

export async function adimDurumu(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const adimId = Number(form.get("adim_id"));
  const a = db.prepare("SELECT metin, bitti FROM adimlar WHERE id = ? AND fikir_id = ?").get(adimId, f.id) as
    | { metin: string; bitti: number }
    | undefined;
  if (!a) return;
  const yeni = a.bitti ? 0 : 1;
  db.prepare("UPDATE adimlar SET bitti = ? WHERE id = ?").run(yeni, adimId);
  kaydet(f.id, `“${a.metin}” adımını ${yeni ? "tamamladı" : "yeniden açtı"}`);
  yenile(f.id);
}

export async function adimSil(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { f } = s;
  const adimId = Number(form.get("adim_id"));
  const a = db.prepare("SELECT metin FROM adimlar WHERE id = ? AND fikir_id = ?").get(adimId, f.id) as
    | { metin: string }
    | undefined;
  if (!a) return;
  db.prepare("DELETE FROM adimlar WHERE id = ?").run(adimId);
  kaydet(f.id, `“${a.metin}” adımını kaldırdı`);
  yenile(f.id);
}

export async function fikirSil(form: FormData) {
  const s = await sahipKontrol(form);
  if (!s) return;
  const { k, f } = s;
  if (metin(form, "onay") !== f.baslik) return;
  db.prepare("DELETE FROM fikirler WHERE id = ? AND kullanici_id = ?").run(f.id, k.id);
  yenile();
  redirect("/fikirler");
}

/** `useActionState` için: başlık eşleşmezse hata döner; eşleşirse siler ve /fikirler'e yönlendirir. */
export async function fikirSilDurumlu(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const s = await sahipKontrol(form);
  if (!s) return { hata: "Fikir bulunamadı." };
  const { k, f } = s;
  if (metin(form, "onay") !== f.baslik) return { hata: "Başlık eşleşmedi." };
  db.prepare("DELETE FROM fikirler WHERE id = ? AND kullanici_id = ?").run(f.id, k.id);
  yenile();
  redirect("/fikirler");
}

const SIKLIKLAR = ["saatlik", "gunluk", "haftalik", "elle"];
const SAAT_BICIMI = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Sıklık ve saati doğrular; geçerliyse yazar. Hata varsa hiçbir şey yazmaz. */
async function siklikYaz(form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const siklik = metin(form, "siklik");
  const saat = metin(form, "saat");
  if (!SIKLIKLAR.includes(siklik)) return { hata: "Geçersiz araştırma sıklığı." };
  const saatGerekli = siklik === "gunluk" || siklik === "haftalik";
  if ((saatGerekli || saat) && !SAAT_BICIMI.test(saat))
    return { hata: "Saat SS:DD biçiminde olmalı (ör. 09:00).", degerler: { siklik, saat } };
  ayarYaz(k.id, "arastirma_sikligi", siklik);
  if (saat) ayarYaz(k.id, "arastirma_saati", saat);
  revalidatePath("/ayarlar");
  return { tamam: "Kaydedildi." };
}

export async function arastirmaSikligiKaydet(form: FormData) {
  await siklikYaz(form);
}

export async function arastirmaSikligiKaydetDurumlu(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  return siklikYaz(form);
}
