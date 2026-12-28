import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Uygulama yalnızca yerelde çalışır; yine de başka sitelerin sayfayı çerçevelemesini ve tür tahminini engelle.
  poweredByHeader: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
