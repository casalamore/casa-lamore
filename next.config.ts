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
