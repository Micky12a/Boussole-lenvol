import Link from "next/link";
import { requireResponsable } from "@/lib/auth";
import { currentTemplate } from "@/lib/templates";
import { KINDS } from "@/lib/config";
import { fmtDate } from "@/lib/format";

export default async function Trames() {
  await requireResponsable();
  const items = await Promise.all(Object.keys(KINDS).map(async (k) => ({ k, t: await currentTemplate(k) as any })));
  return (
    <>
      <div className="head rise"><div><h1>Trames</h1><p>Les questions guidées de chaque type de séance</p></div></div>
      <section className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
        {items.map(({ k, t }, i) => (
          <Link key={k} href={`/admin/trames/${k}`} className="card rise stack" style={{ ["--i" as any]: i, textDecoration: "none" }}>
            <h2>{KINDS[k]}</h2><p className="note">Version {t.version} · publiée le {fmtDate(t.published_at)}</p>
            <p className="note">{t.definition.sections.reduce((n: number, s: any) => n + s.questions.filter((q: any) => q.active).length, 0)} questions actives</p>
          </Link>))}
      </section>
    </>
  );
}
