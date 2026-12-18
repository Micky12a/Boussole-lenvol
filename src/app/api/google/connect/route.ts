import { NextResponse, type NextRequest } from "next/server";
import { requireResponsable } from "@/lib/auth";
import { authUrl, googleConfigured } from "@/lib/google";

export async function GET(req: NextRequest) {
  await requireResponsable();
  if (!googleConfigured()) return NextResponse.redirect(new URL("/admin/parametres?g=config", req.url));
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(authUrl(`${req.nextUrl.origin}/api/google/callback`, state));
  res.cookies.set("g_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
