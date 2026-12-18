import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export type Profile = { id: string; full_name: string; email: string; role: "coach" | "responsable"; active: boolean };

// Retourne le client « utilisateur » : toutes ses lectures passent par les règles d'accès de la base
export async function requireUser() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!profile || !profile.active) redirect("/login?e=acces");
  return { sb, profile: profile as Profile };
}

export async function requireResponsable() {
  const r = await requireUser();
  if (r.profile.role !== "responsable") redirect("/admin");
  return r;
}

// Un dossier n'est accessible que si la base le montre à l'utilisateur
export async function mustSee(sb: Awaited<ReturnType<typeof supabaseServer>>, id: string) {
  const { data } = await sb.from("dossiers").select("*, coach:profiles(full_name)").eq("id", id).maybeSingle();
  if (!data) redirect("/admin/dossiers?e=acces");
  return data as any;
}
