import Link from "next/link";
import { requireResponsable } from "@/lib/auth";
import { inviteCoach, toggleProfile } from "../actions";
import { weekStart } from "@/lib/format";

const ERR: Record<string, string> = { champs: "Nom et e-mail requis.", invitation: "Invitation impossible : vérifiez l'adresse e-mail.", mail: "Le compte est créé, mais l'e-mail n'a pas pu partir (clé Resend ou domaine non vérifié). Corrigez, puis renvoyez l'invitation avec la même adresse." };

export default async function Equipe({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  const { sb, profile } = await requireResponsable();
  const { e, ok } = await searchParams;
  const ws = weekStart(0); const we = new Date(ws.getTime() + 7 * 86400e3);
  const [{ data: ps }, { data: dos }, { data: rdv }] = await Promise.all([
    sb.from("profiles").select("*").order("active", { ascending: false }).order("full_name"),
    sb.from("dossiers").select("coach_id").in("status", ["actif", "en_pause"]),
    sb.from("appointments").select("coach_id").eq("status", "planifie").gte("starts_at", ws.toISOString()).lt("starts_at", we.toISOString()),
  ]);
  return (
    <>
      <div className="head rise"><div><h1>Équipe</h1><p>Coachs et responsables</p></div></div>
      {e && <p className="err">{ERR[e]}</p>}{ok && <p className="badge b-ok" style={{ alignSelf: "flex-start" }}>Invitation envoyée</p>}
      <section className="card rise">
        <div className="list">{((ps ?? []) as any[]).map((p) => {
          const n = ((dos ?? []) as any[]).filter((d) => d.coach_id === p.id).length; const r = ((rdv ?? []) as any[]).filter((x) => x.coach_id === p.id).length;
          return (
            <div key={p.id} className="item">
              <span><b>{p.full_name}</b> <span className="badge b-grey">{p.role === "responsable" ? "Responsable" : "Coach"}</span> {!p.active && <span className="badge b-red">désactivé</span>}<br />
                <span className="note">{p.email} · {n} dossier(s) en cours · {r} rdv cette semaine</span></span>
              <span className="pills">{n > 0 && <Link className="btn btn-sm" href={`/admin/dossiers?v=tous&coach=${p.id}`}>Voir ses dossiers</Link>}
                {p.id !== profile.id && <form action={toggleProfile}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "0" : "1"} /><button className="btn btn-sm">{p.active ? "Désactiver" : "Réactiver"}</button></form>}</span>
            </div>);
        })}</div>
        <p className="note" style={{ marginTop: 10 }}>Un coach désactivé ne peut plus se connecter, mais ses séances restent dans les dossiers. Pensez à réaffecter ses dossiers depuis chaque dossier.</p>
      </section>
      <section className="card rise stack" style={{ ["--i" as any]: 1 }}>
        <h2>Inviter quelqu'un</h2>
        <form action={inviteCoach} className="row" style={{ alignItems: "end" }}>
          <label className="field">Nom<input name="full_name" required /></label>
          <label className="field">E-mail<input name="email" type="email" required /></label>
          <label className="field">Rôle<select name="role"><option value="coach">Coach</option><option value="responsable">Responsable</option></select></label>
          <button className="btn btn-red">Envoyer l'invitation</button>
        </form>
        <p className="note">La personne reçoit un e-mail pour choisir son mot de passe.</p>
      </section>
    </>
  );
}
