"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const MAIN: [string, string][] = [["/admin", "Tableau de bord"], ["/admin/dossiers", "Dossiers"], ["/admin/agenda", "Agenda"], ["/admin/notes", "Mes notes"]];
const MGMT: [string, string][] = [["/admin/equipe", "Équipe"], ["/admin/trames", "Trames"], ["/admin/retours", "Retours testeurs"], ["/admin/journal", "Journal"], ["/admin/parametres", "Paramètres"]];

export default function Nav({ isResp }: { isResp: boolean }) {
  const p = usePathname();
  const nav = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ x: 0, w: 0, on: false });
  const [open, setOpen] = useState(false);
  const isOn = (h: string) => p === h || (h !== "/admin" && p.startsWith(h));
  const mgmtOn = MGMT.some(([h]) => isOn(h));

  useEffect(() => {
    const place = () => {
      const el = nav.current?.querySelector<HTMLElement>("[data-on='1']");
      setInd(el ? { x: el.offsetLeft, w: el.offsetWidth, on: true } : (i) => ({ ...i, on: false }));
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [p, isResp]);
  useEffect(() => setOpen(false), [p]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    addEventListener("mousedown", h);
    return () => removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="navwrap" ref={box}>
      <nav className="pillnav" ref={nav} aria-label="Navigation principale">
        <i className="ind" style={{ transform: `translateX(${ind.x}px)`, width: ind.w, opacity: ind.on ? 1 : 0 }} />
        {MAIN.map(([h, l]) => <Link key={h} href={h} data-on={isOn(h) ? "1" : "0"}>{l}</Link>)}
        {isResp && <button type="button" data-on={mgmtOn ? "1" : "0"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>Gestion ▾</button>}
      </nav>
      {open && <div className="glass menu">{MGMT.map(([h, l]) => <Link key={h} href={h} className={isOn(h) ? "on" : ""}>{l}</Link>)}</div>}
    </div>
  );
}
