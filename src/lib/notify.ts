import { admin } from "@/lib/supabase/admin";

export async function notify(to: string[] | "responsables", kind: string, title: string, body?: string, href?: string) {
  const db = admin();
  let ids: string[] = [];
  if (to === "responsables") {
    const { data } = await db.from("profiles").select("id").eq("role", "responsable").eq("active", true);
    ids = (data ?? []).map((x: any) => x.id);
  } else ids = to;
  if (!ids.length) return;
  await db.from("notifications").insert(ids.map((user_id) => ({ user_id, kind, title, body, href })));
}
