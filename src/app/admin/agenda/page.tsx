import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { busy } from "@/lib/google";
import { createRdv, moveRdv, setRdvStatus } from "../actions";
import { dayKey, dayLabel, fmtDateTime, hm, toUtc, weekStart } from "@/lib/format";

const H0 = 7, HOURS = 13; // grille de 7 h à 20 h

const minOf = (iso: string | Date) => { const t = new Date(new Date(iso).getTime() + 3600e3); return t.getUTCHours() * 60 + t.getUTCMinutes(); };
const ERR: Record<string, string> = { conflit: "Ce coach a déjà un rendez-vous sur ce créneau.", champs: "Complétez le dossier, la date et l'heure.", erreur: "Une erreur est survenue." };

export default async function Agenda({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { sb, profile } = await requireUser();
  const resp = profile.role === "responsable";
  const off = Number(sp.w) || 0;
  const ws = weekStart(off); const we = new Date(ws.getTime() + 7 * 86400e3);
  const filter = resp ? sp.coach ?? "all" : profile.id;

  let q = sb.from("appointments").select("*, dossiers(first_name,last_name,parcours), profiles(full_name)").gte("starts_at", ws.toISOString()).lt("starts_at", we.toISOString()).neq("status", "annule").order("starts_at");
  if (filter !== "all") q = q.eq("coach_id", filter);
  const [{ data: rdvs }, blocks, { data: dossiers }, { data: coaches }, { data: g }, { data: upcoming }] = await Promise.all([
    q, busy(ws, we),
    sb.from("dossiers").select("id,first_name,last_name,status").not("status", "in", "(termine,non_poursuivi)").order("first_name"),
    resp ? sb.from("profiles").select("id,full_name").eq("active", true).order("full_name") : Promise.resolve({ data: [] as any[] }),
    admin().from("google_connection").select("account_email,last_sync_at,last_error").eq("id", 1).maybeSingle(),
    resp ? sb.from("appointments").select("coach_id,starts_at,ends_at").eq("status", "planifie").gte("ends_at", new Date().toISOString()).lt("starts_at", new Date(Date.now() + 8 * 86400e3).toISOString()) : Promise.resolve({ data: [] as any[] }),
  ]);
  const list = (rdvs ?? []) as any[];
  const days = Array.from({ length: 7 }, (_, i) => new Date(ws.getTime() + i * 86400e3));
  const today = dayKey(new Date());
  const sel = sp.rdv ? list.find((a) => a.id === sp.rdv) : null;

  // Créneaux proposés au responsable : premiers moments libres (coach sans rdv, agenda Google libre)
  const sug: { s: Date; c: any }[] = [];
  if (resp) {
    const nextBusy = off === 0 ? blocks : await busy(new Date(), new Date(Date.now() + 8 * 86400e3));
    const ap = (upcoming ?? []) as any[];
    const cl = (coaches ?? []) as any[];
    for (let day = 0; day < 7 && sug.length < 5; day++) {
      const base = toUtc(dayKey(new Date(Date.now() + day * 86400e3)), "00:00");
      if (new Date(base.getTime() + 3600e3).getUTCDay() === 0) continue;
      for (let m = 8 * 60; m <= 17 * 60 + 30 && sug.length < 5; m += 30) {
        const s = new Date(base.getTime() + m * 60e3); const e = new Date(s.getTime() + 45 * 60e3);
        if (s.getTime() < Date.now() + 3600e3 || nextBusy.some((b) => new Date(b.start) < e && new Date(b.end) > s)) continue;
        const free = cl.filter((c) => !ap.some((a) => a.coach_id === c.id && new Date(a.starts_at) < e && new Date(a.ends_at) > s));
        if (!free.length) continue;
        free.sort((a, b) => ap.filter((x) => x.coach_id === a.id).length - ap.filter((x) => x.coach_id === b.id).length);
        sug.push({ s, c: free[0] }); m += 60;
      }
    }
  }
  const slot = sp.slot ? new Date(sp.slot) : null;
  const href = (p: Record<string, string | number | undefined>) => "/admin/agenda?" + new URLSearchParams(Object.entries({ w: off || undefined, coach: sp.coach, ...p }).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString();
  const ago = g?.last_sync_at ? Math.round((Date.now() - new Date(g.last_sync_at).getTime()) / 60000) : null;

  return (
    <>
      <div className="head rise">
        <div><h1>Agenda</h1>
          <p>{g ? (g.last_error ? <span style={{ color: "var(--r)" }}>Google Agenda : erreur de synchronisation</span> : `Google Agenda (${g.account_email}) : ${ago === null ? "connecté" : `synchronisé il y a ${ago} min`}`) : resp ? <>Google Agenda non connecté · <Link href="/admin/parametres">Connecter</Link></> : "Google Agenda non connecté"}</p></div>
        <div className="pills">
          <Link className="btn btn-sm" href={href({ w: off - 1 })}>← Semaine</Link><Link className="btn btn-sm" href={href({ w: undefined })}>Aujourd'hui</Link><Link className="btn btn-sm" href={href({ w: off + 1 })}>Semaine →</Link>
          {resp && <form action="/admin/agenda" className="pills"><select name="coach" defaultValue={filter} style={{ width: "auto" }}><option value="all">Tous les coachs</option>{((coaches ?? []) as any[]).map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select><button className="btn btn-sm">Filtrer</button></form>}
        </div>
      </div>
      {sp.e && <p className="err">{ERR[sp.e] ?? ERR.erreur}</p>}

      <section className="card scroll rise" style={{ ["--i" as any]: 1 }}>
        <div className="wk">
          <div />{days.map((d) => <div key={d.toISOString()} className={`dh ${dayKey(d) === today ? "today" : ""}`}>{dayLabel(d)}</div>)}
          <div className="hrs">{Array.from({ length: HOURS + 1 }, (_, i) => <small key={i} style={{ top: i * 48 }}>{H0 + i}h</small>)}</div>
          {days.map((d, di) => {
            const dk = dayKey(d);
            return (
              <div key={dk} className="day">
                {blocks.filter((b) => dayKey(b.start) === dk).map((b, i) => { const a = Math.max(minOf(b.start), H0 * 60), z = Math.min(minOf(b.end) || 24 * 60, (H0 + HOURS) * 60); return z > a ? <div key={i} className="bz" style={{ top: ((a - H0 * 60) / 60) * 48, height: ((z - a) / 60) * 48 }} title="Occupé dans Google Agenda" /> : null; })}
                {list.filter((a) => dayKey(a.starts_at) === dk).map((a) => {
                  const s = Math.max(minOf(a.starts_at), H0 * 60), e2 = Math.min(minOf(a.ends_at), (H0 + HOURS) * 60);
                  return <Link key={a.id} href={href({ rdv: a.id })} className={`ev ${a.dossiers?.parcours === "entrepreneuriat" ? "ent" : ""} ${a.status !== "planifie" ? "done" : ""} ${a.kind === "visio_orientation" ? "visio" : ""}`} style={{ top: ((s - H0 * 60) / 60) * 48, height: Math.max(((e2 - s) / 60) * 48, 22) }}>
                    <b>{hm(a.starts_at)}</b> {a.dossiers?.first_name} {a.dossiers?.last_name?.[0]}.{resp && filter === "all" ? <><br />{a.profiles?.full_name?.split(" ")[0]}</> : null}</Link>;
                })}
                {di === -1 && null}
              </div>);
          })}
        </div>
        <p className="note" style={{ marginTop: 10 }}>Bordure pointillée : visio d'orientation · zones hachurées : occupé dans Google Agenda.</p>
      </section>

      {sel && (
        <section className="card rise stack">
          <h2>{sel.dossiers?.first_name} {sel.dossiers?.last_name} · {fmtDateTime(sel.starts_at)}</h2>
          <p className="note">{sel.kind === "visio_orientation" ? "Visio d'orientation" : "Séance"} · coach : {sel.profiles?.full_name} · statut : {sel.status}</p>
          <div className="pills">
            {sel.link && <a className="btn btn-sm" href={sel.link} target="_blank">Lien visio</a>}
            <Link className="btn btn-sm" href={`/admin/dossiers/${sel.dossier_id}`}>Ouvrir le dossier</Link>
            {sel.status === "planifie" && <Link className="btn btn-sm btn-yellow" href={`/admin/dossiers/${sel.dossier_id}/seance?kind=${sel.kind === "visio_orientation" ? "visio_orientation" : sel.dossiers?.parcours ?? "employabilite"}&rdv=${sel.id}`}>Démarrer</Link>}
          </div>
          <form action={setRdvStatus} className="pills"><input type="hidden" name="id" value={sel.id} />
            {[["effectue", "Effectué"], ["reporte", "Reporté"], ["absent", "Absent"], ["annule", "Annuler"]].map(([v, l]) => <button key={v} name="status" value={v} className="btn btn-sm">{l}</button>)}</form>
          <form action={moveRdv} className="pills"><input type="hidden" name="id" value={sel.id} />
            <input type="date" name="date" required style={{ width: "auto" }} /><input type="time" name="time" required style={{ width: "auto" }} /><button className="btn btn-sm">Replanifier</button></form>
        </section>
      )}

      <section id="nouveau" className="card rise stack" style={{ ["--i" as any]: 2 }}>
        <h2>Planifier un rendez-vous</h2>
        {sug.length > 0 && <div className="pills"><span className="note">Créneaux proposés :</span>{sug.map(({ s, c }) => <Link key={s.toISOString()} className="btn btn-sm" href={href({ slot: s.toISOString(), c: c.id }) + "#nouveau"}>{dayLabel(s)} {hm(s)} · {c.full_name.split(" ")[0]}</Link>)}</div>}
        <form action={createRdv} className="stack">
          <div className="row">
            <label className="field">Dossier<select name="dossier_id" required defaultValue={sp.dossier ?? ""}><option value="">Choisir…</option>{((dossiers ?? []) as any[]).map((d) => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}</select></label>
            <label className="field">Type<select name="kind"><option value="visio_orientation">Visio d'orientation</option><option value="seance">Séance de coaching</option></select></label>
            {resp && <label className="field">Coach<select name="coach_id" defaultValue={sp.c ?? profile.id}>{((coaches ?? []) as any[]).map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></label>}
            <label className="field">Date<input type="date" name="date" required defaultValue={slot ? dayKey(slot) : ""} /></label>
            <label className="field">Heure<input type="time" name="time" required defaultValue={slot ? hm(slot) : ""} /></label>
            <label className="field">Durée<select name="minutes" defaultValue="45">{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
          </div>
          <label className="field">Lien de visio (Meet, Zoom…)<input name="link" type="url" placeholder="https://" /></label>
          <button className="btn btn-red" style={{ alignSelf: "flex-start" }}>Planifier</button>
        </form>
      </section>
    </>
  );
}
