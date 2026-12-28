import { describe, expect, it } from "vitest";
import { GIZLI_DOSYA } from "@/lib/github";

describe("gizli dosya taraması", () => {
  it.each([
    ".env",
    ".env.local",
    "app/.env.production",
    "id_rsa",
    "anahtarlar/id_ed25519",
    "id_ed25519.pub",
    ".npmrc",
    ".netrc",
    "sertifika.p12",
    "imza.pfx",
    "sunucu.pem",
    "veri/fikir-atolyesi.db",
    "veri/fikir-atolyesi.db-wal",
    "yerel.sqlite",
    "credentials.json",
    "firebase-service-account.json",
    "service-account-prod.json",
    "gcp_service_account.json",
    "serviceAccountKey.json",
    "secrets.yaml",
  ])("%s gizli sayılır", (d) => {
    expect(GIZLI_DOSYA.test(d)).toBe(true);
  });

  it.each(["README.md", ".env.example", ".env.sample", "src/env.ts", "src/lib/db.ts", "package.json", "docs/keys.md"])(
    "%s gizli sayılmaz",
    (d) => {
      expect(GIZLI_DOSYA.test(d)).toBe(false);
    },
  );
});
