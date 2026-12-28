"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ayarYaz } from "@/lib/fikirler";
import { OTURUM_SURELERI, etkinlikYaz } from "@/lib/oturum";
import { basariliGiris, girisKilidi, hataliGirisYaz } from "@/lib/giris-siniri";
import {
  girisGerekli,
  kullaniciVarMi,
  oturumAc,
  oturumCoz,
  oturumKapat,
  sifreDogru,
  sifreOzetle,
} from "@/lib/auth";

/**
 * Form eylemlerinin sonucu. `degerler`: hata durumunda formun yeniden doldurulması için
 * gönderilen alanlar (şifre ve API anahtarı gibi gizli alanlar ASLA geri dönmez).
 */
export type FormDurumu = { hata?: string; tamam?: string; degerler?: Record<string, string> } | undefined;

export async function girisYap(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const kullaniciAdi = String(form.get("kullanici_adi") ?? "").trim();
  const sifre = String(form.get("sifre") ?? "");
  const kilit = girisKilidi(kullaniciAdi);
  if (kilit)
    return {
      hata: `Çok fazla hatalı deneme yapıldı. ${kilit} dakika sonra tekrar dene.`,
      degerler: { kullanici_adi: kullaniciAdi },
    };
  const k = db
    .prepare("SELECT id, sifre_ozeti FROM kullanicilar WHERE kullanici_adi = ?")
    .get(kullaniciAdi) as { id: number; sifre_ozeti: string } | undefined;
  if (!k || !sifreDogru(sifre, k.sifre_ozeti)) {
    hataliGirisYaz(kullaniciAdi);
    return { hata: "Kullanıcı adı ya da şifre yanlış.", degerler: { kullanici_adi: kullaniciAdi } };
  }
  basariliGiris(kullaniciAdi);
  await oturumAc(k.id);
  redirect("/");
}

/** İlk kurulum: henüz hiç kullanıcı yoksa ilk hesabı oluşturur. */
export async function ilkHesabiOlustur(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  if (kullaniciVarMi()) return { hata: "Hesap zaten oluşturulmuş. Giriş yapın." };
  const ad = String(form.get("ad") ?? "").trim();
  const kullaniciAdi = String(form.get("kullanici_adi") ?? "").trim();
  const sifre = String(form.get("sifre") ?? "");
  const tekrar = String(form.get("sifre_tekrar") ?? "");
  if (!ad || !kullaniciAdi) return { hata: "Ad ve kullanıcı adı gerekli." };
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(kullaniciAdi))
    return { hata: "Kullanıcı adı 3-32 karakter olmalı; harf, rakam, nokta, tire ve alt çizgi kullanılabilir." };
  if (sifre.length < 8) return { hata: "Şifre en az 8 karakter olmalı." };
  if (sifre !== tekrar) return { hata: "Şifreler aynı değil." };
  const r = db
    .prepare("INSERT INTO kullanicilar (kullanici_adi, ad, sifre_ozeti) VALUES (?, ?, ?)")
    .run(kullaniciAdi, ad, sifreOzetle(sifre));
  await oturumAc(Number(r.lastInsertRowid));
  redirect("/");
}

export async function cikisYap() {
  await oturumKapat();
  redirect("/giris");
}

export async function sifreDegistir(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const mevcut = String(form.get("mevcut") ?? "");
  const yeni = String(form.get("yeni") ?? "");
  const tekrar = String(form.get("yeni_tekrar") ?? "");
  const kayit = db.prepare("SELECT sifre_ozeti FROM kullanicilar WHERE id = ?").get(k.id) as {
    sifre_ozeti: string;
  };
  if (!sifreDogru(mevcut, kayit.sifre_ozeti)) return { hata: "Mevcut şifre yanlış." };
  if (yeni.length < 8) return { hata: "Yeni şifre en az 8 karakter olmalı." };
  if (yeni !== tekrar) return { hata: "Yeni şifreler aynı değil." };
  db.prepare("UPDATE kullanicilar SET sifre_ozeti = ? WHERE id = ?").run(sifreOzetle(yeni), k.id);
  // Bu oturum dışındaki tüm oturumlar kapanır (başka bir yerde açık kalmış oturum varsa).
  const { token } = await oturumCoz();
  const r = db.prepare("DELETE FROM oturumlar WHERE kullanici_id = ? AND token != ?").run(k.id, token ?? "");
  return { tamam: r.changes ? `Şifre değiştirildi. Diğer ${r.changes} oturum kapatıldı.` : "Şifre değiştirildi." };
}

export async function adDegistir(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const ad = String(form.get("ad") ?? "").trim();
  if (!ad) return { hata: "Ad boş olamaz." };
  db.prepare("UPDATE kullanicilar SET ad = ? WHERE id = ?").run(ad, k.id);
  return { tamam: "Kaydedildi." };
}

/** Ayarlar → Hesap: hareketsizlikte otomatik çıkış süresi (dakika; 0 = kapalı). Alan: `sure`. */
export async function oturumSuresiKaydet(_: FormDurumu, form: FormData): Promise<FormDurumu> {
  const k = await girisGerekli();
  const dk = Number(form.get("sure"));
  if (!OTURUM_SURELERI.some((s) => s.dk === dk)) return { hata: "Geçersiz süre." };
  // Ayarı değiştirmek de bir işlemdir: süre şimdiden başlasın (eski girişe göre hemen çıkış yapılmasın).
  const { token } = await oturumCoz();
  if (token) etkinlikYaz(token);
  ayarYaz(k.id, "oturum_zaman_asimi", String(dk));
  revalidatePath("/", "layout");
  return { tamam: dk ? "Kaydedildi." : "Otomatik çıkış kapatıldı." };
}
