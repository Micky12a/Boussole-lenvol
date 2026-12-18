"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { sendFeedback } from "@/app/admin/actions";

export default function FeedbackButton() {
  const page = usePathname();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="fb no-print">
      {open && (
        <form className="glass fbp stack" action={async (fd) => { await sendFeedback(fd); setDone(true); setOpen(false); setTimeout(() => setDone(false), 3000); }}>
          <h3>Un retour sur Boussole ?</h3>
          <input type="hidden" name="page" value={page} />
          <select name="kind" defaultValue="remarque"><option value="remarque">Remarque</option><option value="gain">Ça me fait gagner du temps</option><option value="ajuster">À ajuster</option><option value="bug">Problème</option><option value="idee">Idée</option></select>
          <textarea name="message" rows={4} required placeholder="Dites-nous ce qui marche ou ce qui gêne…" />
          <button className="btn btn-red btn-sm" style={{ alignSelf: "flex-start" }}>Envoyer</button>
        </form>
      )}
      <button type="button" className="btn btn-yellow" onClick={() => setOpen((o) => !o)}>{done ? "Merci !" : "Un retour ?"}</button>
    </div>
  );
}
