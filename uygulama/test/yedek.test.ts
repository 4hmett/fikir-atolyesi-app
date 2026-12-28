import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { YEDEK_SAYISI, gunlukYedek, yedekAl, yedekKlasoru, yedekleriListele, yerelTarih } from "@/lib/yedek";
import { kullaniciOlustur } from "./yardimci";

describe("günlük yedek", () => {
  it("günde bir kez alınır ve veriyi içerir", () => {
    kullaniciOlustur("yedekli");
    const gun = new Date(2026, 11, 20, 10, 0);
    const y = gunlukYedek(gun);
    expect(y?.ad).toBe("fikir-atolyesi-2026-12-20.db");
    expect(gunlukYedek(new Date(2026, 11, 20, 23, 0))).toBeNull();

    const kopya = new DatabaseSync(path.join(yedekKlasoru(), y!.ad), { readOnly: true });
    const r = kopya.prepare("SELECT kullanici_adi FROM kullanicilar").all() as { kullanici_adi: string }[];
    kopya.close();
    expect(r.map((x) => x.kullanici_adi)).toContain("yedekli");
  });

  it(`en yeni ${YEDEK_SAYISI} yedek kalır`, () => {
    for (let i = 1; i <= 20; i++) yedekAl(new Date(2026, 0, i));
    const liste = yedekleriListele();
    expect(liste).toHaveLength(YEDEK_SAYISI);
    expect(liste[0].tarih).toBe("2026-12-20"); // önceki testin yedeği en yenisi
    expect(liste.at(-1)!.tarih > "2026-01-06").toBe(true);
  });

  it("yarım kalmış geçici dosya bırakmaz", () => {
    expect(fs.readdirSync(yedekKlasoru()).filter((d) => d.endsWith(".tmp"))).toHaveLength(0);
  });

  it("yerel tarih iki haneli ay ve gün verir", () => {
    expect(yerelTarih(new Date(2026, 2, 5))).toBe("2026-03-05");
  });
});
