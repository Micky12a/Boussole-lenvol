import { requireResponsable } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { googleConfigured } from "@/lib/google";
import { disconnectGoogle, saveSettings } from "../actions";
import { fmtDateTime } from "@/lib/format";

const G: Record<string, string> = { ok: "Google Agenda est connecté.", config: "Les clés Google ne sont pas encore renseignées sur le serveur.", etat: "Connexion interrompue, réessayez.", erreur: "Connexion refusée par Google, réessayez." };

export default async function Parametres({ searchParams }: { searchParams: Promise<{ ok?: string; g?: string }> }) {
  await requireResponsable();
  const { ok, g } = await searchParams;
  const [s, { data: c }] = await Promise.all([getSettings(), admin().from("google_connection").select("account_email,calendar_id,last_sync_at,last_error,connected_at").eq("id", 1).maybeSingle()]);
  return (
    <>
      <div className="head rise"><div><h1>Paramètres</h1></div></div>
      {ok && <p className="badge b-ok" style={{ alignSelf: "flex-start" }}>Enregistré</p>}{g && <p className={g === "ok" ? "badge b-ok" : "err"} style={{ alignSelf: "flex-start" }}>{G[g]}</p>}
      <form action={saveSettings} className="card rise stack">
        <h2>Général</h2>
        <label className="field">Nom de l'entreprise<input name="org_name" defaultValue={s.org_name} required /></label>
        <label className="field">Modalités de paiement (affichées lors du cadrage en visio)<textarea name="payment_instructions" rows={3} defaultValue={s.payment_instructions} /></label>
        <label className="field">Identifiant de l'agenda Google à utiliser (« primary » = agenda principal du compte connecté)<input name="calendar_id" defaultValue={c?.calendar_id ?? s.calendar_id} /></label>
        <button className="btn btn-red" style={{ alignSelf: "flex-start" }}>Enregistrer</button>
      </form>
      <section className="card rise stack" style={{ ["--i" as any]: 1 }}>
        <h2>Google Agenda</h2>
        {c ? (<>
          <p>Connecté avec <b>{c.account_email}</b> depuis le {fmtDateTime(c.connected_at)}.</p>
          <p className="note">{c.last_sync_at ? `Dernière synchronisation : ${fmtDateTime(c.last_sync_at)}.` : "Aucune synchronisation pour l'instant."} {c.last_error && <span style={{ color: "var(--r)" }}>Dernière erreur : {c.last_error}</span>}</p>
          <div className="pills"><a className="btn btn-sm" href="/api/google/connect">Reconnecter</a><form action={disconnectGoogle}><button className="btn btn-sm">Déconnecter</button></form></div>
        </>) : (<>
          <p className="note">Les rendez-vous créés dans Boussole sont copiés dans l'agenda choisi, et ses plages occupées apparaissent dans l'agenda de Boussole.</p>
          {googleConfigured() ? <a className="btn btn-red" style={{ alignSelf: "flex-start" }} href="/api/google/connect">Connecter Google Agenda</a> : <p className="err">Ajoutez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans les variables d'environnement.</p>}
        </>)}
      </section>
    </>
  );
}
