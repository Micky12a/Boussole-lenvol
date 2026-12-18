import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  const { sb } = await requireUser();
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().replace(/[%,()*]/g, "");
  if (q.length < 2) return Response.json([]);
  const like = `%${q}%`;
  const { data } = await sb.from("dossiers").select("id,first_name,last_name,ref").or(`first_name.ilike.${like},last_name.ilike.${like},ref.ilike.${like},phone.ilike.${like}`).limit(8);
  return Response.json((data ?? []).map((d: any) => ({ label: `${d.first_name} ${d.last_name} · ${d.ref}`, href: `/admin/dossiers/${d.id}` })));
}
