import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { claimDossier } from "../actions";
import { daysSince } from "@/lib/format";
import { PARCOURS, STATUTS } from "@/lib/config";

export default async function Dossiers({ searchParams }: { searchParams: Promise<{ v?: string; q?: string; coach?: string; e?: string }> }) {
  const { sb, profile } = await requireUser();
  const { v = "pipeline", q, coach, e } = await searchParams;
  const resp = profile.role === "responsable";
  const tab = (k: string, l: string) => <Link key={k} href={`/admin/dossiers?v=${k}`} className={`btn btn-sm ${v === k ? "btn-red" : ""}`}>{l}</Link>;

  let body: React.ReactNode;
  if (v === "pipeline") {
    const [{ data: dos }, { data: pool }] = await Promise.all([
      sb.from("dossiers").select("id,first_name,last_name,status,orientation_pressentie,created_at,coach:profiles(full_name)").in("status", ["a_orienter", "visio_planifiee", "visio_faite"]).order("created_at"),
      resp ? Promise.resolve({ data: [] as any[] }) : sb.from("pool").select("*").order("created_at"),
    ]);
    const cols: [string, string][] = [["a_orienter", "À orienter"], ["visio_planifiee", "Visio planifiée"], ["visio_faite", "En attente de décision"]];
    body = (
      <div className="kanban">
        {cols.map(([k, l], ci) => {
          const rows = ((dos ?? []) as any[]).filter((d) => d.status === k);
          const pl = k === "a_orienter" ? ((pool ?? []) as any[]) : [];
          return (
            <section key={k} className="col rise" style={{ ["--i" as any]: ci + 1 }}>
              <h3>{l}<span className="badge b-grey">{rows.length + pl.length}</span></h3>
              {rows.map((d) => { const w = daysSince(d.created_at) ?? 0; return (
                <Link key={d.id} href={`/admin/dossiers/${d.id}`} className={`pcard ${w >= 5 ? "w2" : w >= 2 ? "w1" : ""}`}>
                  <b>{d.first_name} {d.last_name}</b>
                  <span className="note">{d.orientation_pressentie || "Orientation à définir"} · {w} j d'attente</span>
                  <span className="note">{d.coach?.full_name ? `Coach : ${d.coach.full_name}` : "Sans coach"}</span>
                </Link>); })}
              {pl.map((d) => (
                <div key={d.id} className="pcard">
                  <b>{d.first_name}</b><span className="note">{d.situation || "Situation non précisée"} · {d.orientation_pressentie || "—"} · {daysSince(d.created_at)} j</span>
                  <form action={claimDossier}><input type="hidden" name="id" value={d.id} /><button className="btn btn-sm btn-yellow">Prendre en charge</button></form>
                </div>))}
              {rows.length + pl.length === 0 && <p className="note">Rien ici.</p>}
            </section>);
        })}
      </div>
    );
  } else {
    let qb = sb.from("dossiers").select("id,first_name,last_name,ref,parcours,status,sessions_planned,last_session_at,coach_id,coach:profiles(full_name),seances(id)").order("updated_at", { ascending: false }).limit(200);
    if (v === "actifs") qb = qb.in("status", ["actif", "en_pause"]);
    if (coach) qb = qb.eq("coach_id", coach);
    const term = (q ?? "").replace(/[%,()*]/g, "").trim();
    if (term) qb = qb.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,ref.ilike.%${term}%`);
    const { data } = await qb;
    body = (
      <section className="card scroll rise">
        <table className="t">
          <thead><tr><th>Nom</th><th>Parcours</th><th>Statut</th><th>Coach</th><th>Séances</th><th>Dernière</th></tr></thead>
          <tbody>
            {((data ?? []) as any[]).length === 0 && <tr><td colSpan={6} className="mut">Aucun dossier.</td></tr>}
            {((data ?? []) as any[]).map((d) => (
              <tr key={d.id}>
                <td><Link href={`/admin/dossiers/${d.id}`}><b>{d.first_name} {d.last_name}</b></Link><br /><span className="note">{d.ref}</span></td>
                <td>{d.parcours ? <span className={`badge ${PARCOURS[d.parcours].cls}`}>{PARCOURS[d.parcours].label}</span> : "—"}</td>
                <td><span className={`badge ${STATUTS[d.status].cls}`}>{STATUTS[d.status].label}</span></td>
                <td>{d.coach?.full_name ?? "—"}</td>
                <td>{(d.seances ?? []).length}{d.sessions_planned ? ` / ${d.sessions_planned}` : ""}</td>
                <td>{d.last_session_at ? `${daysSince(d.last_session_at)} j` : "—"}</td>
              </tr>))}
          </tbody>
        </table>
      </section>
    );
  }
  return (
    <>
      <div className="head rise"><div><h1>Dossiers</h1></div>
        <div className="pills">{tab("pipeline", "Pipeline")}{tab("actifs", "Coachés actifs")}{tab("tous", "Tous")}</div></div>
      {e === "pris" && <p className="err">Ce dossier vient d'être pris en charge par quelqu'un d'autre.</p>}
      {e === "acces" && <p className="err">Vous n'avez pas accès à ce dossier.</p>}
      {v !== "pipeline" && <form className="pills" action="/admin/dossiers"><input type="hidden" name="v" value={v} /><input name="q" defaultValue={q} placeholder="Rechercher un nom ou une référence" style={{ maxWidth: 320 }} /><button className="btn btn-sm">Chercher</button></form>}
      {body}
    </>
  );
}
