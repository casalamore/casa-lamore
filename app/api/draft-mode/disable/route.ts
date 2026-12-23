import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

/** Sale de la vista previa del Studio (botón «Salir de la vista previa» de la web). */
export async function GET(request: NextRequest) {
  (await draftMode()).disable();
  return NextResponse.redirect(new URL("/", request.url));
}
