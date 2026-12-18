"use client";
import { useEffect, useRef, useState } from "react";

export default function UserMenu({ name, role, children }: { name: string; role: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    addEventListener("mousedown", h);
    return () => removeEventListener("mousedown", h);
  }, []);
  const initials = name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className="avatar" aria-label="Mon compte" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{initials}</button>
      {open && (
        <div className="glass drop" style={{ width: 270 }}>
          <p><b>{name}</b><br /><span className="note">{role}</span></p>
          <div className="stack" style={{ marginTop: 14 }}>{children}</div>
        </div>
      )}
    </div>
  );
}
