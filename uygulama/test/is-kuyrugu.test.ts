import { describe, expect, it } from "vitest";
import { isEkle, isIptalEt, isiHemenBaslat, turIsiniHemenBaslat } from "@/lib/is-kuyrugu";
import { ayarYaz } from "@/lib/fikirler";
import { fikirOlustur, kullaniciOlustur } from "./yardimci";

describe("iş sırası", () => {
  it("aynı fikir için açık iş varken yenisi eklenmez", () => {
    const kid = kullaniciOlustur("k1");
    const fid = fikirOlustur(kid);
    const a = isEkle(kid, "arastirma", fid, "sen");
    const b = isEkle(kid, "arastirma", fid, "sen");
    expect(a.yeni).toBe(true);
    expect(b).toEqual({ isId: a.isId, yeni: false });
    // Farklı tür ayrı iş açar.
    expect(isEkle(kid, "fikir_onerisi", fid, "sen").yeni).toBe(true);
  });

  it("iptal edilen işin yerine yenisi eklenebilir", () => {
    const kid = kullaniciOlustur("k2");
    const fid = fikirOlustur(kid);
    const a = isEkle(kid, "arastirma", fid, "sen");
    expect(isIptalEt(kid, a.isId)).toEqual({ fikirId: fid, tur: "arastirma" });
    expect(isIptalEt(kid, a.isId)).toBeNull();
    expect(isEkle(kid, "arastirma", fid, "sen").yeni).toBe(true);
  });

  it("başka kullanıcının işi iptal edilemez", () => {
    const k1 = kullaniciOlustur("k3");
    const k2 = kullaniciOlustur("k4");
    const a = isEkle(k1, "sistem_onerisi", null, "sen");
    expect(isIptalEt(k2, a.isId)).toBeNull();
  });

  it("Şimdi çalıştır: olmayan ya da başkasının işi başlatılmaz", () => {
    const k1 = kullaniciOlustur("k5");
    const k2 = kullaniciOlustur("k6");
    const a = isEkle(k1, "sistem_onerisi", null, "sen");
    expect(isiHemenBaslat(k2, a.isId)).toEqual({ durum: "is-yok" });
    expect(isiHemenBaslat(k1, 99999)).toEqual({ durum: "is-yok" });
    expect(turIsiniHemenBaslat(k2, "sistem_onerisi", null)).toEqual({ durum: "is-yok" });
  });

  it("Şimdi çalıştır: ücret kilidi varken Claude başlatılmaz", () => {
    const kid = kullaniciOlustur("k7");
    const a = isEkle(kid, "sistem_onerisi", null, "sen");
    ayarYaz(kid, "claude_ucret_kilidi", "Deneme");
    expect(isiHemenBaslat(kid, a.isId)).toEqual({ durum: "ucret-riski", neden: "Deneme" });
  });
});
