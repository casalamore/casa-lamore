import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, validAdminCookie } from "@/lib/admin/session-token";

/**
 * - Panel (/admin): sin sesión, directamente a la página de entrada, antes de pintar nada. Las
 *   páginas y acciones del panel lo siguen comprobando también (requireAdmin).
 * - Idiomas (lib/i18n.ts): la web está en app/(site)/[lang]. El inglés va sin prefijo: /about se
 *   sirve por dentro desde /en/about (la dirección no cambia). /en/… lleva a /… (una sola dirección
 *   por página). El español, /es/…, va tal cual.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const login = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    if (!login && !(await validAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value))) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/es" || pathname.startsWith("/es/")) return NextResponse.next();
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  const url = request.nextUrl.clone();
  url.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

// Todo menos la API, el Studio, los archivos de Next.js y los de public (los que llevan punto: .js,
// .svg, .png, sitemap.xml, robots.txt…).
export const config = { matcher: ["/admin", "/admin/:path*", "/((?!api|studio|_next|admin|.*\\..*).*)"] };
