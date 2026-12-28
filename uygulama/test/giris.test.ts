import { describe, expect, it } from "vitest";
import { EN_FAZLA_DENEME, KILIT_DK, basariliGiris, girisKilidi, hataliGirisYaz } from "@/lib/giris-siniri";
import { db } from "@/lib/db";

describe("giriş denemesi sınırı", () => {
  it(`${EN_FAZLA_DENEME - 1} hatalı denemede kilit yok, ${EN_FAZLA_DENEME}. denemede var`, () => {
    for (let i = 0; i < EN_FAZLA_DENEME - 1; i++) hataliGirisYaz("ahmet");
    expect(girisKilidi("ahmet")).toBeNull();
    hataliGirisYaz("ahmet");
    const kalan = girisKilidi("ahmet");
    expect(kalan).not.toBeNull();
    expect(kalan!).toBeGreaterThanOrEqual(1);
    expect(kalan!).toBeLessThanOrEqual(KILIT_DK);
  });

  it("kullanıcı adı büyük-küçük harf ve boşluk fark etmez", () => {
    for (let i = 0; i < EN_FAZLA_DENEME; i++) hataliGirisYaz("  Ayse ");
    expect(girisKilidi("ayse")).not.toBeNull();
  });

  it("başka bir kullanıcı adı etkilenmez", () => {
    expect(girisKilidi("mehmet")).toBeNull();
  });

  it("başarılı giriş sayacı sıfırlar", () => {
    for (let i = 0; i < EN_FAZLA_DENEME - 1; i++) hataliGirisYaz("zeynep");
    basariliGiris("zeynep");
    hataliGirisYaz("zeynep");
    expect(girisKilidi("zeynep")).toBeNull();
  });

  it(`${KILIT_DK} dakikadan eski denemeler sayılmaz`, () => {
    const eski = db.prepare("INSERT INTO giris_denemeleri (kullanici_adi, zaman) VALUES (?, datetime('now', ?))");
    for (let i = 0; i < EN_FAZLA_DENEME; i++) eski.run("can", `-${KILIT_DK + 1} minutes`);
    expect(girisKilidi("can")).toBeNull();
  });
});
