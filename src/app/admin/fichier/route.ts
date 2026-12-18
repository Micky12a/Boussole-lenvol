import { requireUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";

// Ouvre un fichier de dossier : accessible seulement si la base montre ce dossier à l'utilisateur
export async function GET(req: Request) {
  const { sb } = await requireUser();
  const path = new URL(req.url).searchParams.get("path") ?? "";
  const { data: doc } = await sb.from("dossier_docs").select("id").eq("storage_path", path).maybeSingle();
  if (!doc) return new Response("Introuvable", { status: 404 });
  const { data } = await admin().storage.from("dossiers").createSignedUrl(path, 300);
  if (!data?.signedUrl) return new Response("Introuvable", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
