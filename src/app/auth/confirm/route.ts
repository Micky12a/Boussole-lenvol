import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Lien des e-mails d'invitation et de réinitialisation : ouvre la session puis envoie vers la page de mot de passe
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const token_hash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as "invite" | "recovery" | "email" | null;
  if (token_hash && type) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(new URL("/bienvenue", req.url));
    console.error("auth/confirm :", error.message);
  }
  return NextResponse.redirect(new URL("/login?e=lien", req.url));
}