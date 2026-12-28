import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { asamaAyikla, claudeBaslat, ucretKilidi, ucretliAyarBul } from "@/lib/claude-gorev";
import { ayarYaz } from "@/lib/fikirler";
import { db } from "@/lib/db";
import { kullaniciOlustur } from "./yardimci";

describe("ücret koruması: ayar dosyası taraması", () => {
  let ev: string;
  let calisma: string;
  const eskiEv = process.env.USERPROFILE;
  const eskiHome = process.env.HOME;

  beforeEach(() => {
    ev = fs.mkdtempSync(path.join(os.tmpdir(), "fikir-ev-"));
    calisma = fs.mkdtempSync(path.join(os.tmpdir(), "fikir-calisma-"));
    process.env.USERPROFILE = ev;
    process.env.HOME = ev;
  });
  afterEach(() => {
    process.env.USERPROFILE = eskiEv;
    process.env.HOME = eskiHome;
  });

  const yaz = (kok: string, dosya: string, icerik: unknown) => {
    fs.mkdirSync(path.join(kok, ".claude"), { recursive: true });
    fs.writeFileSync(path.join(kok, ".claude", dosya), JSON.stringify(icerik));
  };

  it("temiz ayarlarda risk yok", () => {
    yaz(ev, "settings.json", { model: "sonnet", env: { DISABLE_TELEMETRY: "1" } });
    expect(ucretliAyarBul(calisma)).toBeNull();
  });

  it("kullanıcı ayarındaki ANTHROPIC_API_KEY yakalanır", () => {
    yaz(ev, "settings.json", { env: { ANTHROPIC_API_KEY: "sk-ant-sahte" } });
    expect(ucretliAyarBul(calisma)).toContain("ANTHROPIC_API_KEY");
  });

  it("çalışma klasöründeki apiKeyHelper yakalanır", () => {
    yaz(calisma, "settings.local.json", { apiKeyHelper: "echo sahte" });
    expect(ucretliAyarBul(calisma)).toContain("apiKeyHelper");
  });

  it("Bedrock ve Vertex yönlendirmeleri yakalanır", () => {
    yaz(calisma, "settings.json", { env: { CLAUDE_CODE_USE_BEDROCK: "1" } });
    expect(ucretliAyarBul(calisma)).toContain("CLAUDE_CODE_USE_BEDROCK");
  });

  it("bozuk ayar dosyası atlanır", () => {
    fs.mkdirSync(path.join(ev, ".claude"), { recursive: true });
    fs.writeFileSync(path.join(ev, ".claude", "settings.json"), "{bozuk");
    expect(ucretliAyarBul(calisma)).toBeNull();
  });
});

describe("ücret kilidi", () => {
  it("kilit varken Claude hiç başlatılmaz ve kayıt açılmaz", () => {
    const kid = kullaniciOlustur("kilit");
    ayarYaz(kid, "claude_ucret_kilidi", "Deneme nedeni");
    expect(ucretKilidi(kid)).toBe("Deneme nedeni");
    const s = claudeBaslat(kid, "serbest", "merhaba", "sen");
    expect(s).toEqual({ durum: "ucret-riski", neden: "Deneme nedeni" });
    const n = db.prepare("SELECT COUNT(*) AS n FROM claude_gorevleri WHERE kullanici_id = ?").get(kid) as { n: number };
    expect(n.n).toBe(0);
  });
});

describe("aşama etiketi", () => {
  it("normal etiket okunur ve metinden silinir", () => {
    expect(asamaAyikla("Plan hazır.\n[[AŞAMA: plan]]")).toEqual({ metin: "Plan hazır.", asama: "plan" });
  });
  it("büyük harf ve Türkçe karakter tanınır", () => {
    expect(asamaAyikla("Tamam.\n[[AŞAMA: GELİŞTİRME]]").asama).toBe("gelistirme");
  });
  it("kalın yazılmış etiket tanınır", () => {
    const r = asamaAyikla("Hazır.\n**[[AŞAMA: prototip]]**");
    expect(r).toEqual({ metin: "Hazır.", asama: "prototip" });
  });
  it("bilinmeyen aşama null döner, metin korunur", () => {
    expect(asamaAyikla("Sadece metin").asama).toBeNull();
    expect(asamaAyikla("Sadece metin").metin).toBe("Sadece metin");
  });
});
