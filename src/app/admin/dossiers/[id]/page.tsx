import Link from "next/link";
import { requireUser, mustSee } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import Dial from "@/components/Dial";
import { addDoc, assignDossier, deleteDoc, setDossierStatus, toggleAction, uploadDoc, claimDossier } from "../../actions";
import { KINDS, PARCOURS, STATUTS } from "@/lib/config";
import { fmtDate, fmtDateTime, wa } from "@/lib/format";

export default async function Dossier({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; e?: string }> }) {
  const { id } = await params; const { ok, e } = await searchParams;
  const { sb, profile } = await requireUser();
  const d = await mustSee(sb, id);
  const resp = profile.role === "responsable";

  // Chaque ouverture est tracée (une fois par heure et par personne)
  const db = admin();
  const { data: seen } = await db.from("audit_log").select("id").eq("actor", profile.full_name).eq("action", "dossier_consulte").eq("target", d.ref).gte("at", new Date(Date.now() - 3600e3).toISOString()).limit(1);
  if (!seen?.length) await db.from("audit_log").insert({ actor: profile.full_name, action: "dossier_consulte", target: d.ref });

  const [{ data: seances }, { data: docs }, { data: rdvs }, { data: coaches }] = await Promise.all([
    sb.from("seances").select("*, coach:profiles(full_name)").eq("dossier_id", id).order("held_at", { ascending: false }),
    sb.from("dossier_docs").select("*").eq("dossier_id", id).order("created_at", { ascending: false }),
    sb.from("appointments").select("*").eq("dossier_id", id).eq("status", "planifie").gte("starts_at", new Date().toISOString()).order("starts_at").limit(3),
    resp ? sb.from("profiles").select("id,full_name").eq("active", true).order("full_name") : Promise.resolve({ data: [] as any[] }),
  ]);
  const ss = (seances ?? []) as any[];
  const coaching = ss.filter((s) => s.kind !== "visio_orientation").length;
  const pre = ["a_orienter", "visio_planifiee", "visio_faite"].includes(d.status);
  const startKind = pre ? "visio_orientation" : d.parcours ?? "employabilite";
  const st = STATUTS[d.status];

  return (
    <>
      {ok && <p className="badge b-ok" style={{ alignSelf: "flex-start" }}>Séance enregistrée</p>}
      {e === "fichier" && <p className="err">Fichier refusé (4 Mo maximum).</p>}
      <section className="card rise stack">
        <div className="head">
          <div><h1>{d.first_name} {d.last_name}</h1>
            <p className="pills" style={{ marginTop: 8 }}>
              <span className={`badge ${st.cls}`}>{st.label}</span>
              {d.parcours && <span className={`badge ${PARCOURS[d.parcours].cls}`}>{PARCOURS[d.parcours].label}</span>}
              <span className="note">{d.ref} · coach référent : {d.coach?.full_name ?? "non attribué"}</span></p></div>
          <div className="pills">
            {!d.coach_id && !resp && <form action={claimDossier}><input type="hidden" name="id" value={id} /><button className="btn btn-yellow">Prendre en charge</button></form>}
            {d.coach_id && <Link className="btn btn-red" href={`/admin/dossiers/${id}/seance?kind=${startKind}`}>{pre ? "Démarrer la visio d'orientation" : "Démarrer une séance"}</Link>}
            <Link className="btn" href={`/admin/agenda?dossier=${id}#nouveau`}>Planifier un rendez-vous</Link>
            {d.status === "actif" && <form action={setDossierStatus} className="pills"><input type="hidden" name="id" value={id} /><button name="status" value="en_pause" className="btn btn-sm">Mettre en pause</button><button name="status" value="termine" className="btn btn-sm">Terminer</button></form>}
            {d.status === "en_pause" && <form action={setDossierStatus} className="pills"><input type="hidden" name="id" value={id} /><button name="status" value="actif" className="btn btn-sm">Reprendre</button></form>}
          </div>
        </div>
        <p className="note">{d.phone} · {d.email} · {d.situation ?? "situation non précisée"} · <a href={wa(d.phone, `Bonjour ${d.first_name}, `)} target="_blank">WhatsApp</a></p>
        {resp && <form action={assignDossier} className="pills"><input type="hidden" name="id" value={id} />
          <select name="coach_id" defaultValue={d.coach_id ?? ""} style={{ maxWidth: 260 }}><option value="">Choisir un coach…</option>{((coaches ?? []) as any[]).map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select>
          <button className="btn btn-sm">{d.coach_id ? "Réaffecter" : "Affecter"}</button></form>}
      </section>

      <div className="two">
        <section className="card rise" style={{ ["--i" as any]: 1 }}>
          <h2>Le fil du parcours</h2>
          <div className="fil" style={{ marginTop: 14 }}>
            {ss.length === 0 && <p className="mut">Aucune séance enregistrée.</p>}
            {ss.map((s) => (
              <article key={s.id} className="node stack" style={{ gap: 8 }}>
                <div><b>{KINDS[s.kind] ?? s.kind}</b> <span className="note">· {fmtDate(s.held_at)} · {s.coach?.full_name ?? "coach"}</span></div>
                {s.key_points && <p>{s.key_points}</p>}
                {(s.actions ?? []).map((a: any, i: number) => (
                  <form key={i} action={toggleAction} className={`act ${a.done ? "done" : ""}`}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="i" value={i} />
                    <button aria-label={a.done ? "Marquer à faire" : "Marquer fait"}>{a.done ? "✓" : ""}</button><span>{a.text}</span></form>))}
                {(s.answers ?? []).length > 0 && <details><summary className="note">Réponses de la trame ({s.answers.length})</summary>
                  <div className="stack" style={{ marginTop: 8 }}>{s.answers.map((a: any) => <p key={a.id}><b className="note">{a.label}</b><br />{String(a.value)}</p>)}</div></details>}
              </article>))}
          </div>
        </section>

        <div className="stack">
          <section className="card rise stack" style={{ ["--i" as any]: 2, alignItems: "center", textAlign: "center" }}>
            <Dial done={coaching} planned={d.sessions_planned ?? 0} parcours={d.parcours} />
            <p className="note">{coaching} séance(s) réalisée(s){d.sessions_planned ? ` sur ${d.sessions_planned} prévues` : ""}</p>
          </section>
          <section className="card rise stack" style={{ ["--i" as any]: 3 }}>
            <h3>Repères de cadrage</h3>
            <p className="note">Objectif : {d.objective ?? "—"}<br />Durée conseillée : {d.duration_months ? `${d.duration_months} mois` : "—"} · Début : {d.start_date ? fmtDate(d.start_date) : "—"}<br />Coût indicatif : {d.cost_estimate ?? "—"}</p>
            <p className="note">Prochain rendez-vous : {(rdvs ?? [])[0] ? fmtDateTime((rdvs as any[])[0].starts_at) : "aucun"}</p>
            {!pre && d.project_text && <details><summary className="note">Demande initiale</summary><p style={{ marginTop: 8 }}>{d.project_text}</p></details>}
          </section>
          <section className="card rise stack" style={{ ["--i" as any]: 4 }}>
            <h3>Documents et pièces utiles</h3>
            {((docs ?? []) as any[]).map((x) => (
              <div key={x.id} className="item" style={{ padding: "6px 0" }}>
                <span>{x.kind === "lien" ? <a href={x.body ?? "#"} target="_blank">{x.title}</a> : x.kind === "fichier" ? <a href={`/admin/fichier?path=${encodeURIComponent(x.storage_path)}`} target="_blank">{x.title}</a> : <details><summary>{x.title}</summary><p style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{x.body}</p></details>}
                  <span className="note"> · {x.added_by}</span></span>
                {(x.added_by === profile.full_name || resp) && <form action={deleteDoc}><input type="hidden" name="id" value={x.id} /><button className="btn btn-sm">Retirer</button></form>}
              </div>))}
            <details><summary className="note">Ajouter une note ou un lien</summary>
              <form action={addDoc} className="stack" style={{ marginTop: 10 }}><input type="hidden" name="dossier_id" value={id} />
                <select name="kind"><option value="note">Note partagée</option><option value="lien">Lien</option></select>
                <input name="title" placeholder="Titre" required /><textarea name="body" rows={3} placeholder="Texte ou adresse du lien" />
                <button className="btn btn-sm" style={{ alignSelf: "flex-start" }}>Ajouter</button></form></details>
            <details><summary className="note">Téléverser un fichier</summary>
              <form action={uploadDoc} className="stack" style={{ marginTop: 10 }}><input type="hidden" name="dossier_id" value={id} />
                <input name="title" placeholder="Titre (facultatif)" /><input name="file" type="file" required />
                <button className="btn btn-sm" style={{ alignSelf: "flex-start" }}>Téléverser</button></form></details>
          </section>
        </div>
      </div>
    </>
  );
}
