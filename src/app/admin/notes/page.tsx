import { requireUser } from "@/lib/auth";
import NotesApp from "@/components/NotesApp";

export default async function Notes() {
  const { sb } = await requireUser();
  const { data } = await sb.from("coach_notes").select("id,title,body,updated_at").order("updated_at", { ascending: false });
  return (
    <>
      <div className="head rise"><div><h1>Mes notes</h1><p>Privées : seul vous les voyez. Elles restent là tant que vous ne les supprimez pas.</p></div></div>
      <NotesApp initial={(data ?? []) as any} />
    </>
  );
}
