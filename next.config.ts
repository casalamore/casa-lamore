import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Para ver la web en desarrollo desde el móvil, en la misma wifi (solo afecta a «npm run dev»).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  experimental: {
    // Página 404 propia (app/global-not-found.tsx): la web y el Studio tienen cada uno su <html>.
    globalNotFound: true,
  },
  // El panel, el Studio y el carrito, fuera de Google (sin nombrarlos en robots.txt).
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/admin/:path*", headers: noindex },
      { source: "/studio/:path*", headers: noindex },
      { source: "/carrito", headers: noindex },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
