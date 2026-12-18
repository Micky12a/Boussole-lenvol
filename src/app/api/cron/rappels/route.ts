import { admin } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";
import { hm } from "@/lib/format";

// Tâche planifiée (toutes les 15 min) : rappels de rendez-vous et dossiers à relancer
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Non autorisé", { status: 401 });
  const db = admin(); const now = Date.now();

  const { data: rdvs } = await db.from("appointments").select("id,coach_id,starts_at,kind,dossier_id,dossiers(first_name,last_name)")
    .eq("status", "planifie").is("reminded_at", null)
    .gte("starts_at", new Date(now + 20 * 60e3).toISOString()).lte("starts_at", new Date(now + 80 * 60e3).toISOString());
  for (const r of (rdvs ?? []) as any[]) {
    await notify([r.coach_id], "rdv", `Rendez-vous à ${hm(r.starts_at)}`, `${r.dossiers?.first_name ?? ""} ${r.dossiers?.last_name ?? ""}`.trim(), "/admin/agenda");
    await db.from("appointments").update({ reminded_at: new Date().toISOString() }).eq("id", r.id);
  }

  const old = new Date(now - 21 * 86400e3).toISOString(); const wk = new Date(now - 7 * 86400e3).toISOString();
  const { data: stale } = await db.from("dossiers").select("id,first_name,last_name,coach_id,status,last_session_at,created_at,start_date")
    .in("status", ["actif", "a_orienter"]).or(`stale_notified_at.is.null,stale_notified_at.lt.${wk}`);
  for (const d of (stale ?? []) as any[]) {
    const ref = d.status === "actif" ? (d.last_session_at ?? d.start_date ?? d.created_at) : d.created_at;
    const limit = d.status === "actif" ? old : new Date(now - 3 * 86400e3).toISOString();
    if (new Date(ref).toISOString() >= limit) continue;
    const name = `${d.first_name} ${d.last_name}`;
    const msg = d.status === "actif" ? "Aucune séance depuis plus de 3 semaines." : "En attente d'une visio depuis plus de 3 jours.";
    await notify("responsables", "alerte", `À relancer : ${name}`, msg, `/admin/dossiers/${d.id}`);
    if (d.coach_id && d.status === "actif") await notify([d.coach_id], "alerte", `À relancer : ${name}`, msg, `/admin/dossiers/${d.id}`);
    await db.from("dossiers").update({ stale_notified_at: new Date().toISOString() }).eq("id", d.id);
  }
  return Response.json({ rappels: rdvs?.length ?? 0 });
}
