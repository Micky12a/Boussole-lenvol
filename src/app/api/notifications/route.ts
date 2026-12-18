import { supabaseServer } from "@/lib/supabase/server";
import { admin } from "@/lib/supabase/admin";

export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return Response.json({ items: [], unread: 0 }, { status: 401 });
  const { data } = await sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(25);
  const items = data ?? [];
  return Response.json({ items, unread: items.filter((n: any) => !n.read_at).length });
}

export async function POST(req: Request) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Non connecté", { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  let q = admin().from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  if (id) q = q.eq("id", id);
  await q;
  return Response.json({ ok: true });
}
