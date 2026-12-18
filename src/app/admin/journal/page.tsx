import { requireResponsable } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";

export default async function Journal() {
  const { sb } = await requireResponsable();
  const { data } = await sb.from("audit_log").select("*").order("at", { ascending: false }).limit(300);
  return (
    <>
      <div className="head rise"><div><h1>Journal d'activité</h1><p>300 dernières actions, y compris les ouvertures de dossiers</p></div></div>
      <section className="card scroll rise">
        <table className="t"><thead><tr><th>Date</th><th>Qui</th><th>Action</th><th>Concerne</th><th>Détail</th></tr></thead>
          <tbody>{((data ?? []) as any[]).map((r) => <tr key={r.id}><td>{fmtDateTime(r.at)}</td><td>{r.actor}</td><td>{r.action}</td><td>{r.target}</td><td className="note">{r.detail ? JSON.stringify(r.detail) : ""}</td></tr>)}</tbody></table>
      </section>
    </>
  );
}
