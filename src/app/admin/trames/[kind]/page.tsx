import Link from "next/link";
import { requireResponsable } from "@/lib/auth";
import { currentTemplate } from "@/lib/templates";
import TemplateEditor from "@/components/TemplateEditor";
import { KINDS } from "@/lib/config";
import { fmtDateTime } from "@/lib/format";

export default async function Trame({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ ok?: string; e?: string }> }) {
  const { sb } = await requireResponsable();
  const { kind } = await params; const { ok, e } = await searchParams;
  if (!KINDS[kind]) return <p className="err">Trame inconnue.</p>;
  const cur = await currentTemplate(kind);
  const { data: versions } = await sb.from("template_versions").select("version,published_at,published_by").eq("kind", kind).order("version", { ascending: false });
  return (
    <>
      <div className="head rise"><div><h1>{KINDS[kind]}</h1><p>Version actuelle : {cur.version}</p></div><Link className="btn" href="/admin/trames">Toutes les trames</Link></div>
      {ok && <p className="badge b-ok" style={{ alignSelf: "flex-start" }}>Nouvelle version publiée</p>}{e && <p className="err">La trame est invalide.</p>}
      <TemplateEditor kind={kind} initial={cur.definition} />
      <section className="card rise"><h3>Historique</h3>
        <div className="list">{((versions ?? []) as any[]).map((v) => <div key={v.version} className="item"><span>Version {v.version}</span><span className="note">{fmtDateTime(v.published_at)} · {v.published_by}</span></div>)}</div></section>
    </>
  );
}
