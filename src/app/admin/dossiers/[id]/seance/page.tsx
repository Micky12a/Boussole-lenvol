import Link from "next/link";
import { requireUser, mustSee } from "@/lib/auth";
import { currentTemplate } from "@/lib/templates";
import { getSettings } from "@/lib/settings";
import SessionRunner from "@/components/SessionRunner";
import { KINDS } from "@/lib/config";

export default async function Seance({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kind?: string; rdv?: string; e?: string }> }) {
  const { id } = await params; const { kind: k, rdv, e } = await searchParams;
  const { sb } = await requireUser();
  const d = await mustSee(sb, id);
  const kind = k && KINDS[k] ? k : ["a_orienter", "visio_planifiee", "visio_faite"].includes(d.status) ? "visio_orientation" : d.parcours ?? "employabilite";
  const [tpl, settings, { data: prev }, { data: notes }] = await Promise.all([
    currentTemplate(kind), getSettings(),
    sb.from("seances").select("held_at,key_points,actions").eq("dossier_id", id).order("held_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("coach_notes").select("id,title,body").order("updated_at", { ascending: false }),
  ]);
  return (
    <>
      <div className="head rise"><div><h1>{d.first_name} {d.last_name}</h1><p>{KINDS[kind]} · version {tpl.version} de la trame</p></div>
        <Link className="btn" href={`/admin/dossiers/${id}`}>Quitter</Link></div>
      {e && <p className="err">L'enregistrement a échoué, vos réponses sont conservées dans le brouillon. Réessayez.</p>}
      <SessionRunner dossier={d} kind={kind} kindLabel={KINDS[kind]} definition={tpl.definition} rdvId={rdv ?? ""} payment={settings.payment_instructions} prev={prev as any} notes={(notes ?? []) as any} />
    </>
  );
}
