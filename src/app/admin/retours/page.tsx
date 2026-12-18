import { requireResponsable } from "@/lib/auth";
import { setFeedbackStatus } from "../actions";
import { fmtDateTime } from "@/lib/format";

const L: Record<string, string> = { remarque: "Remarque", gain: "Gain de temps", ajuster: "À ajuster", bug: "Problème", idee: "Idée" };

export default async function Retours() {
  const { sb } = await requireResponsable();
  const { data } = await sb.from("feedback").select("*").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <div className="head rise"><div><h1>Retours testeurs</h1><p>Ce que l'équipe remonte pendant la phase de test</p></div></div>
      <section className="card rise list">
        {((data ?? []) as any[]).length === 0 && <p className="mut item">Aucun retour pour le moment.</p>}
        {((data ?? []) as any[]).map((f) => (
          <div key={f.id} className="item" style={{ alignItems: "flex-start" }}>
            <span style={{ flex: 1, minWidth: 220 }}><span className="badge b-grey">{L[f.kind] ?? f.kind}</span> <b>{f.user_name}</b> <span className="note">· {fmtDateTime(f.created_at)} · {f.page}</span><br />{f.message}</span>
            <form action={setFeedbackStatus} className="pills"><input type="hidden" name="id" value={f.id} />
              <select name="status" defaultValue={f.status} style={{ width: "auto" }}><option value="nouveau">Nouveau</option><option value="pris">Pris en compte</option><option value="traite">Traité</option></select><button className="btn btn-sm">OK</button></form>
          </div>))}
      </section>
    </>
  );
}
