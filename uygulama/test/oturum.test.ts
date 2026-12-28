import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { ayarYaz } from "@/lib/fikirler";
import { hareketsizlikKontrol } from "@/lib/oturum";
import { kullaniciOlustur } from "./yardimci";

const dkOnce = (dk: number) => new Date(Date.now() - dk * 60_000).toISOString();

function oturum(kid: number, token: string, sonEtkinlik: string | null) {
  db.prepare("INSERT INTO oturumlar (token, kullanici_id, bitis, son_etkinlik) VALUES (?, ?, ?, ?)").run(
    token,
    kid,
    new Date(Date.now() + 86_400_000).toISOString(),
    sonEtkinlik,
  );
  return { token, kullanici_id: kid, son_etkinlik: sonEtkinlik };
}

describe("hareketsizlikte otomatik çıkış", () => {
  it("süre dolunca oturum kapanır ve nedeni yazılır", () => {
    const kid = kullaniciOlustur("o1");
    ayarYaz(kid, "oturum_zaman_asimi", "15");
    const r = hareketsizlikKontrol(oturum(kid, "t1", dkOnce(20)));
    expect(r.kapandi).toBe(true);
    const s = db.prepare("SELECT kapanma_nedeni FROM oturumlar WHERE token = 't1'").get() as { kapanma_nedeni: string };
    expect(s.kapanma_nedeni).toBe("hareketsiz");
  });

  it("süre dolmadıysa kalan süre döner", () => {
    const kid = kullaniciOlustur("o2");
    ayarYaz(kid, "oturum_zaman_asimi", "15");
    const r = hareketsizlikKontrol(oturum(kid, "t2", dkOnce(5)));
    expect(r.kapandi).toBe(false);
    expect(r.kalanSn).toBeGreaterThan(9 * 60);
    expect(r.kalanSn).toBeLessThanOrEqual(10 * 60);
  });

  it("arka planda Claude çalışırken kapanmaz", () => {
    const kid = kullaniciOlustur("o3");
    ayarYaz(kid, "oturum_zaman_asimi", "15");
    db.prepare("INSERT INTO claude_gorevleri (kullanici_id, tur, komut) VALUES (?, 'isler', 'x')").run(kid);
    const r = hareketsizlikKontrol(oturum(kid, "t3", dkOnce(60)));
    expect(r).toMatchObject({ kapandi: false, mesgul: true });
  });

  it("2 saatten uzun takılı kalmış iş otomatik çıkışı durdurmaz", () => {
    const kid = kullaniciOlustur("o4");
    ayarYaz(kid, "oturum_zaman_asimi", "15");
    db.prepare(
      "INSERT INTO is_kuyrugu (kullanici_id, agent, tur, durum, alinma) VALUES (?, 'pazar', 'arastirma', 'alindi', datetime('now', '-3 hours'))",
    ).run(kid);
    expect(hareketsizlikKontrol(oturum(kid, "t4", dkOnce(20))).kapandi).toBe(true);
  });

  it("kapalıyken çıkış yapmaz ve zamanı tazeler", () => {
    const kid = kullaniciOlustur("o5");
    ayarYaz(kid, "oturum_zaman_asimi", "0");
    const r = hareketsizlikKontrol(oturum(kid, "t5", dkOnce(120)));
    expect(r.kapandi).toBe(false);
    const s = db.prepare("SELECT son_etkinlik FROM oturumlar WHERE token = 't5'").get() as { son_etkinlik: string };
    expect(Date.now() - Date.parse(s.son_etkinlik)).toBeLessThan(5_000);
  });
});
