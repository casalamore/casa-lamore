import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, validAdminCookie } from "@/lib/admin/session-token";

/**
 * Panel (/admin): sin sesión, directamente a la página de entrada, antes de pintar nada. Las
 * páginas y acciones del panel lo siguen comprobando también (requireAdmin).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const login = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  if (!login && !(await validAdminCookie(request.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
