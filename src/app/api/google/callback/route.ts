import { NextResponse, type NextRequest } from "next/server";
import { requireResponsable } from "@/lib/auth";
import { exchangeCode } from "@/lib/google";
import { admin } from "@/lib/supabase/admin";
import { log } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { profile } = await requireResponsable();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/parametres?g=${q}`, req.url));
  if (!code || !state || state !== req.cookies.get("g_state")?.value) return back("etat");
  try {
    const { refresh, email } = await exchangeCode(code, `${req.nextUrl.origin}/api/google/callback`);
    await admin().from("google_connection").upsert({ id: 1, refresh_token: refresh, account_email: email, last_error: null, connected_at: new Date().toISOString() });
    await log(profile.full_name, "google_connecte", email ?? undefined);
    return back("ok");
  } catch { return back("erreur"); }
}
