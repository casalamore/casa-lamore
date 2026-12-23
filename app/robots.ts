import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// robots.txt: todo indexable salvo el carrito y la API. (El panel y el Studio no se nombran aquí,
// para no anunciarlos: llevan la cabecera «noindex», ver next.config.ts.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/carrito", "/api/"] },
      // Robots que copian webs para entrenar IA: no aportan visitas y gastan tráfico.
      {
        userAgent: ["GPTBot", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Applebot-Extended", "Bytespider", "Meta-ExternalAgent", "Diffbot", "Omgilibot"],
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
