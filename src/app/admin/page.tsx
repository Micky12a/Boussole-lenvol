import Link from "next/link";
import CountUp from "@/components/CountUp";
import Dial from "@/components/Dial";
import { requireUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { dayKey, daysSince, hm, toUtc, weekStart } from "@/lib/format";

export default async function Dashboard() {
  const { sb, profile } = await requireUser();
  const resp = profile.role === "responsable";
  const day = dayKey(new Date()); const d0 = toUtc(day, "00:00"); const d1 = new Date(d0.getTime() + 86400e3);
  const wk = weekStart(0); const wk1 = new Date(wk.getTime() + 7 * 86400e3);

  const [rdvs, dos, pool, seances, coaches, wkRdv, left] = await Promise.all([
    sb.from("appointments").select("*, dossiers(first_name,last_name,status)").eq("status", "planifie").gte("starts_at", d0.toISOString()).lt("starts_at", d1.toISOString()).order("starts_at"),
    sb.from("dossiers").select("id,first_name,last_name,parcours,coach_id,status,last_session_at,start_date,duration_months,created_at").in("status", ["actif", "en_pause", "a_orienter", "visio_planifiee", "visio_faite"]),
    sb.from("pool").select("id"),
    sb.from("seances").select("id", { count: "exact", head: true }).gte("held_at", wk.toISOString()).lt("held_at", wk1.toISOString()),
    resp ? sb.from("profiles").select("id,full_name,role").eq("active", true).order("full_name") : Promise.resolve({ data: [] as any[] }),
    resp ? sb.from("appointments").select("coach_id").eq("status", "planifie").gte("starts_at", wk.toISOString()).lt("starts_at", wk1.toISOString()) : Promise.resolve({ data: [] as any[] }),
    sb.from("appointments").select("id", { count: "exact", head: true }).eq("status", "planifie").gte("starts_at", new Date().toISOString()).lt("starts_at", wk1.toISOString()),
  ]);
  const all = (dos.data ?? []) as any[]; const todays = (rdvs.data ?? []) as any[];
  const actifs = all.filter((d) => d.status === "actif");
  const prospects = resp ? all.filter((d) => d.status === "a_orienter").length : (pool.data ?? []).length + all.filter((d) => d.status === "a_orienter").length;
  const watch = actifs.map((d) => {
    const since = daysSince(d.last_session_at ?? d.start_date);
    const end = d.start_date && d.duration_months ? Math.round((new Date(d.start_date).getTime() + d.duration_months * 30 * 86400e3 - Date.now()) / 86400e3) : null;
    return { d, since, end };
  }).filter((x) => (x.since ?? 0) >= 21 || (x.end !== null && x.end <= 14)).slice(0, 8);
  const load = (id: string) => ({ a: actifs.filter((d) => d.coach_id === id).length, r: ((wkRdv.data ?? []) as any[]).filter((x) => x.coach_id === id).length });
  const maxA = Math.max(1, ...((coaches.data ?? []) as any[]).map((c) => load(c.id).a));
  const kpis: [string, number][] = [["Coachés actifs", actifs.length], ["Prospects à orienter", prospects], ["Rendez-vous aujourd'hui", todays.length], ["Séances cette semaine", seances.count ?? 0]];

  return (
    <>
      <section className="card hero rise" style={{ ["--i" as any]: 0 }}>
        <div>
          <div className="eyebrow">Votre cap du jour</div>
          <h1>Bonjour, {profile.full_name.split(" ")[0]}</h1>
          <p>{todays.length ? `${todays.length} rendez-vous aujourd'hui, le premier à ${hm(todays[0].starts_at)}.` : "Aucun rendez-vous prévu aujourd'hui."}</p>
          <div className="pills"><Link href="/admin/agenda" className="btn">Mon agenda</Link><Link href="/admin/dossiers" className="btn btn-yellow">Voir les dossiers</Link></div>
        </div>
        <div style={{ textAlign: "center" }}>
          <Dial dark done={seances.count ?? 0} planned={(seances.count ?? 0) + (left.count ?? 0)} parcours="employabilite" />
          <p className="note" style={{ color: "rgba(255,255,255,.7)", margin: 0 }}>séances cette semaine</p>
        </div>
      </section>

      <section className="card strip rise" style={{ ["--i" as any]: 1 }}>
        {kpis.map(([l, v]) => <div key={l}><b><CountUp to={v} /></b><span>{l}</span></div>)}
      </section>

      <div className="two">
        <section className="card rise" style={{ ["--i" as any]: 5 }}>
          <h2>Aujourd'hui</h2>
          <div className="list">
            {todays.length === 0 && <p className="mut item">Rien de prévu.</p>}
            {todays.map((a) => (
              <div className="item" key={a.id}>
                <span><b>{hm(a.starts_at)}</b> · {a.dossiers?.first_name} {a.dossiers?.last_name} <span className="badge b-grey">{a.kind === "visio_orientation" ? "Visio" : "Séance"}</span></span>
                <span className="pills">{a.link && <a className="btn btn-sm" href={a.link} target="_blank">Lien visio</a>}
                  <Link className="btn btn-sm btn-yellow" href={`/admin/dossiers/${a.dossier_id}/seance?kind=${a.kind === "visio_orientation" ? "visio_orientation" : (all.find((d) => d.id === a.dossier_id)?.parcours ?? "employabilite")}&rdv=${a.id}`}>Démarrer</Link></span>
              </div>
            ))}
          </div>
        </section>
        <section className="card rise" style={{ ["--i" as any]: 6 }}>
          <h2>À surveiller</h2>
          <div className="list">
            {watch.length === 0 && <p className="mut item">Rien à signaler.</p>}
            {watch.map(({ d, since, end }) => (
              <Link key={d.id} href={`/admin/dossiers/${d.id}`} className="item" style={{ textDecoration: "none" }}>
                <b>{d.first_name} {d.last_name}</b>
                <span className="note">{(since ?? 0) >= 21 ? `Sans séance depuis ${since} j` : `Fin de durée dans ${Math.max(end ?? 0, 0)} j`}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {resp && (
        <section className="card rise" style={{ ["--i" as any]: 7 }}>
          <h2>Charge par coach</h2>
          <div className="stack" style={{ marginTop: 12 }}>
            {((coaches.data ?? []) as any[]).map((c) => { const l = load(c.id); return (
              <div key={c.id}><div className="item" style={{ padding: "0 0 6px" }}><span>{c.full_name}</span><span className="note">{l.a} dossier(s) actif(s) · {l.r} rdv cette semaine</span></div>
                <div className="bar"><i style={{ width: `${(l.a / maxA) * 100}%` }} /></div></div>
            ); })}
          </div>
        </section>
      )}
    </>
  );
}
