"use client";
import { useEffect, useRef, useState } from "react";
import { saveSeance } from "@/app/admin/actions";
import OrientationDial from "@/components/OrientationDial";
import type { Definition } from "@/lib/templates";

type Props = {
  dossier: any; kind: string; kindLabel: string; definition: Definition; rdvId: string; payment: string;
  prev: { held_at: string; key_points: string | null; actions: { text: string; done: boolean }[] } | null;
  notes: { id: string; title: string; body: string }[];
};

export default function SessionRunner({ dossier, kind, kindLabel, definition, rdvId, payment, prev, notes }: Props) {
  const isVisio = kind === "visio_orientation";
  const sections = definition.sections.map((s) => ({ ...s, questions: s.questions.filter((q) => q.active) })).filter((s) => s.questions.length);
  const steps = [...sections.map((s) => s.title), "Synthèse", ...(isVisio ? ["Cadrage"] : [])];
  const key = `boussole:draft:${dossier.id}:${kind}`;

  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [keyPoints, setKeyPoints] = useState("");
  const [actions, setActions] = useState<string[]>([""]);
  const [cad, setCad] = useState({ parcours: dossier.parcours ?? "", duration_months: "", sessions_planned: "", cost_estimate: "", objective: dossier.objective ?? "", outcome: "" });
  const [saved, setSaved] = useState("");
  const [activeId, setActiveId] = useState("key_points");
  const [noteId, setNoteId] = useState(notes[0]?.id ?? "");
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(key) || "null");
      if (d) { setAnswers(d.answers || {}); setKeyPoints(d.keyPoints || ""); setActions(d.actions?.length ? d.actions : [""]); setCad((c) => ({ ...c, ...d.cad })); }
    } catch {}
  }, [key]);
  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(key, JSON.stringify({ answers, keyPoints, actions, cad })); setSaved(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })); } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [answers, keyPoints, actions, cad, key]);

  const set = (id: string, v: any) => setAnswers((a) => ({ ...a, [id]: v }));
  function insertFromNote() {
    const el = noteRef.current; if (!el) return;
    const part = el.selectionStart !== el.selectionEnd ? el.value.slice(el.selectionStart, el.selectionEnd) : el.value;
    if (activeId === "key_points") setKeyPoints((v) => (v ? v + "\n" : "") + part);
    else set(activeId, (answers[activeId] ? answers[activeId] + "\n" : "") + part);
  }

  const payload = JSON.stringify({ answers, key_points: keyPoints, actions, cadrage: isVisio ? cad : undefined });
  const pct = ((i + 1) / steps.length) * 100;
  const sec = sections[i];
  const note = notes.find((n) => n.id === noteId);

  return (
    <form action={saveSeance} onSubmit={() => { try { localStorage.removeItem(key); } catch {} }}
      onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault(); }} className="runner">
      <input type="hidden" name="dossier_id" value={dossier.id} /><input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="rdv_id" value={rdvId} /><input type="hidden" name="payload" value={payload} />
      <div className="card stack">
        <div className="item" style={{ padding: 0 }}><h2>{kindLabel}</h2><span className="note">{saved ? `Brouillon enregistré à ${saved} sur cet appareil` : ""}</span></div>
        <div className="prog" aria-hidden><i style={{ width: `${pct}%` }} /></div>
        <div className="steps">{steps.map((s, k) => <span key={s} className={k === i ? "on" : ""}>{s}</span>)}</div>

        {sec && sec.questions.map((q) => (
          <label key={q.id} className="field">{q.label}{q.required ? " *" : ""}
            {q.type === "long" && <textarea rows={4} value={answers[q.id] ?? ""} onFocus={() => setActiveId(q.id)} onChange={(e) => set(q.id, e.target.value)} />}
            {q.type === "text" && <input value={answers[q.id] ?? ""} onFocus={() => setActiveId(q.id)} onChange={(e) => set(q.id, e.target.value)} />}
            {q.type === "number" && <input type="number" value={answers[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} />}
            {q.type === "date" && <input type="date" value={answers[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} />}
            {q.type === "check" && <input type="checkbox" checked={!!answers[q.id]} onChange={(e) => set(q.id, e.target.checked)} />}
            {q.type === "choice" && <select value={answers[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)}><option value="">—</option>{(q.options ?? []).map((o) => <option key={o}>{o}</option>)}</select>}
          </label>
        ))}

        {i === sections.length && (<>
          <label className="field">Points clés de la séance<textarea rows={5} value={keyPoints} onFocus={() => setActiveId("key_points")} onChange={(e) => setKeyPoints(e.target.value)} /></label>
          <div className="stack">
            <b style={{ fontSize: ".88rem" }}>Actions à réaliser avant la prochaine séance</b>
            {actions.map((a, k) => <input key={k} value={a} placeholder="Une action concrète" onChange={(e) => setActions((x) => x.map((v, j) => (j === k ? e.target.value : v)))} />)}
            <button type="button" className="btn btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setActions((x) => [...x, ""])}>Ajouter une action</button>
          </div>
        </>)}

        {isVisio && i === steps.length - 1 && (<>
          <h3>Orientation du parcours</h3>
          <OrientationDial value={cad.parcours} onChange={(v) => setCad((c) => ({ ...c, parcours: v }))} />
          <div className="row">
            <label className="field">Durée conseillée (mois)<select value={cad.duration_months} onChange={(e) => setCad({ ...cad, duration_months: e.target.value })}><option value="">—</option>{[1, 2, 3, 4, 5, 6, 9, 12].map((m) => <option key={m} value={m}>{m} mois</option>)}</select></label>
            <label className="field">Nombre de séances<input type="number" min="1" value={cad.sessions_planned} onChange={(e) => setCad({ ...cad, sessions_planned: e.target.value })} /></label>
            <label className="field">Coût indicatif<input value={cad.cost_estimate} placeholder="ex. formule 3 mois" onChange={(e) => setCad({ ...cad, cost_estimate: e.target.value })} /></label>
          </div>
          <p className="note">Paiement : {payment}</p>
          <label className="field">Objectif principal<textarea rows={3} value={cad.objective} onChange={(e) => setCad({ ...cad, objective: e.target.value })} /></label>
          <label className="field">Issue de la visio
            <select value={cad.outcome} onChange={(e) => setCad({ ...cad, outcome: e.target.value })}>
              <option value="">Choisir l'issue…</option><option value="attente">En attente de retour ou de décision</option><option value="valide">Validé : prêt pour le coaching (démarre maintenant)</option>
              <option value="non_poursuivi">Non poursuivi : clôturer</option><option value="reporter">À reporter ou à réorienter</option>
            </select>
          </label>
          {cad.outcome === "valide" && !cad.parcours && <p className="err">Fixez l'orientation avant de valider.</p>}
        </>)}

        <div className="pills" style={{ justifyContent: "space-between" }}>
          <button type="button" className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
          {i < steps.length - 1 ? <button key="next" type="button" className="btn btn-red" onClick={() => setI(i + 1)}>Suivant</button>
            : <button key="save" type="submit" className="btn btn-red" disabled={isVisio && (!cad.outcome || (cad.outcome === "valide" && !cad.parcours))}>Enregistrer la séance</button>}
        </div>
      </div>

      <aside className="stack">
        {isVisio && <div className="card stack"><h3>Réponses du formulaire</h3>
          <p className="note">{dossier.situation || "Situation non précisée"} · orientation pressentie : {dossier.orientation_pressentie || "—"}</p>
          <p>{dossier.project_text || "—"}</p><p className="note">Disponibilités : {dossier.availability || "—"}</p></div>}
        <div className="card stack"><h3>Dernière séance</h3>
          {prev ? (<><p className="note">{new Date(prev.held_at).toLocaleDateString("fr-FR")}</p><p>{prev.key_points || "—"}</p>
            {prev.actions.map((a, k) => <div key={k} className={`act ${a.done ? "done" : ""}`}><button type="button" tabIndex={-1} aria-hidden>{a.done ? "✓" : ""}</button><span>{a.text}</span></div>)}</>)
            : <p className="note">Première séance de ce dossier.</p>}
        </div>
        <div className="card stack"><h3>Mes notes</h3>
          {notes.length === 0 ? <p className="note">Vous n'avez pas encore de note.</p> : (<>
            <select value={noteId} onChange={(e) => setNoteId(e.target.value)}>{notes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</select>
            <textarea ref={noteRef} readOnly rows={6} value={note?.body ?? ""} />
            <button type="button" className="btn btn-sm" onClick={insertFromNote}>Copier la sélection dans le champ actif</button></>)}
        </div>
      </aside>
    </form>
  );
}