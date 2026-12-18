"use client";
import { useEffect, useRef, useState } from "react";
import { createNote, deleteNote, saveNote } from "@/app/admin/actions";

type Note = { id: string; title: string; body: string; updated_at: string };

export default function NotesApp({ initial }: { initial: Note[] }) {
  const [notes, setNotes] = useState<Note[]>(initial);
  const [sel, setSel] = useState<string | null>(initial[0]?.id ?? null);
  const [state, setState] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cur = notes.find((n) => n.id === sel) ?? null;

  function edit(patch: Partial<Note>) {
    if (!cur) return;
    const next = { ...cur, ...patch };
    setNotes((ns) => ns.map((n) => (n.id === cur.id ? next : n)));
    setState("Enregistrement…");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => { await saveNote(next.id, next.title, next.body); setState("Enregistré"); }, 800);
  }
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function add() { const { id } = await createNote(); setNotes((n) => [{ id, title: "Nouvelle note", body: "", updated_at: new Date().toISOString() }, ...n]); setSel(id); }
  async function del() { if (!cur || !confirm("Supprimer cette note définitivement ?")) return; await deleteNote(cur.id); const rest = notes.filter((n) => n.id !== cur.id); setNotes(rest); setSel(rest[0]?.id ?? null); }

  return (
    <div className="notes">
      <aside className="card stack" style={{ padding: 12 }}>
        <button className="btn btn-red btn-sm" onClick={add}>Nouvelle note</button>
        {notes.length === 0 && <p className="note">Aucune note pour l'instant.</p>}
        {notes.map((n) => <button key={n.id} className={`nitem ${n.id === sel ? "unread" : ""}`} onClick={() => setSel(n.id)}><b>{n.title}</b></button>)}
      </aside>
      <section className="card stack">
        {cur ? (<>
          <input aria-label="Titre" value={cur.title} onChange={(e) => edit({ title: e.target.value })} style={{ fontWeight: 700 }} />
          <textarea aria-label="Contenu" value={cur.body} onChange={(e) => edit({ body: e.target.value })} rows={18} placeholder="Écrivez ici. Vos notes restent privées et vous les retrouvez à chaque connexion." />
          <div className="item" style={{ padding: 0 }}><span className="note">{state}</span><button className="btn btn-sm" onClick={del}>Supprimer</button></div>
        </>) : <p className="mut">Créez une note pour commencer.</p>}
      </section>
    </div>
  );
}
