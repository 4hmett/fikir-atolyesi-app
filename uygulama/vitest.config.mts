import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const yol = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": yol("./src"),
      // "server-only" yalnızca Next.js derlemesinde anlamlı; testte boş modül.
      "server-only": yol("./test/server-only.ts"),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/kurulum.ts"],
    environment: "node",
    // Her test dosyası kendi geçici veritabanıyla ayrı süreçte çalışır.
    pool: "forks",
  },
});
