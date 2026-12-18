"use client";
import { useState } from "react";
import { publishTemplate } from "@/app/admin/actions";
import type { Definition, Question } from "@/lib/templates";

const TYPES: [Question["type"], string][] = [["text", "Texte court"], ["long", "Texte long"], ["choice", "Choix"], ["number", "Nombre"], ["date", "Date"], ["check", "Case à cocher"]];
const uid = () => Math.random().toString(36).slice(2, 8);
function move<T>(a: T[], i: number, d: number) { const j = i + d; if (j < 0 || j >= a.length) return a; const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; }

export default function TemplateEditor({ kind, initial }: { kind: string; initial: Definition }) {
  const [def, setDef] = useState<Definition>(initial);
  const upSec = (si: number, f: (s: Definition["sections"][0]) => any) => setDef((d) => ({ sections: d.sections.map((s, k) => (k === si ? f(s) : s)) }));
  const upQ = (si: number, qi: number, p: Partial<Question>) => upSec(si, (s) => ({ ...s, questions: s.questions.map((q, k) => (k === qi ? { ...q, ...p } : q)) }));

  return (
    <form action={publishTemplate} className="stack">
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="definition" value={JSON.stringify(def)} />
      {def.sections.map((s, si) => (
        <section key={s.id} className="card stack">
          <div className="pills">
            <input aria-label="Titre de la section" value={s.title} onChange={(e) => upSec(si, (x) => ({ ...x, title: e.target.value }))} style={{ flex: 1, fontWeight: 700 }} />
            <button type="button" className="btn btn-sm" onClick={() => setDef((d) => ({ sections: move(d.sections, si, -1) }))}>↑</button>
            <button type="button" className="btn btn-sm" onClick={() => setDef((d) => ({ sections: move(d.sections, si, 1) }))}>↓</button>
            <button type="button" className="btn btn-sm" onClick={() => setDef((d) => ({ sections: d.sections.filter((_, k) => k !== si) }))}>Retirer</button>
          </div>
          {s.questions.map((q, qi) => (
            <div key={q.id} className="stack" style={{ borderTop: "1px solid var(--line)", paddingTop: 12, opacity: q.active ? 1 : .55 }}>
              <div className="pills">
                <input aria-label="Question" value={q.label} onChange={(e) => upQ(si, qi, { label: e.target.value })} style={{ flex: 1 }} />
                <select aria-label="Type" value={q.type} onChange={(e) => upQ(si, qi, { type: e.target.value as Question["type"] })} style={{ width: "auto" }}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <label className="note"><input type="checkbox" checked={q.active} onChange={(e) => upQ(si, qi, { active: e.target.checked })} /> Active</label>
                <button type="button" className="btn btn-sm" onClick={() => upSec(si, (x) => ({ ...x, questions: move(x.questions, qi, -1) }))}>↑</button>
                <button type="button" className="btn btn-sm" onClick={() => upSec(si, (x) => ({ ...x, questions: move(x.questions, qi, 1) }))}>↓</button>
                <button type="button" className="btn btn-sm" onClick={() => upSec(si, (x) => ({ ...x, questions: x.questions.filter((_, k) => k !== qi) }))}>Retirer</button>
              </div>
              {q.type === "choice" && <textarea rows={3} aria-label="Options" placeholder="Une option par ligne" value={(q.options ?? []).join("\n")} onChange={(e) => upQ(si, qi, { options: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} />}
            </div>
          ))}
          <button type="button" className="btn btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => upSec(si, (x) => ({ ...x, questions: [...x.questions, { id: "q_" + uid(), label: "Nouvelle question", type: "long", active: true }] }))}>Ajouter une question</button>
        </section>
      ))}
      <div className="pills">
        <button type="button" className="btn" onClick={() => setDef((d) => ({ sections: [...d.sections, { id: "s_" + uid(), title: "Nouvelle section", questions: [] }] }))}>Ajouter une section</button>
        <button className="btn btn-red">Publier une nouvelle version</button>
      </div>
      <p className="note">Chaque publication crée une nouvelle version. Les comptes-rendus déjà enregistrés ne changent jamais.</p>
    </form>
  );
}
