"use client";
import { useRef } from "react";

const ANG: Record<string, number> = { employabilite: -62, mixte: 0, entrepreneuriat: 62 };
const LAB: [string, string][] = [["employabilite", "Employabilité"], ["mixte", "Mixte"], ["entrepreneuriat", "Entrepreneuriat"]];

// Le coach fait glisser l'aiguille (ou touche une étiquette) pour fixer l'orientation
export default function OrientationDial({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  function drag(e: React.PointerEvent) {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + (r.height * 150) / 200);
    const th = Math.max(-80, Math.min(80, (Math.atan2(dx, -dy) * 180) / Math.PI));
    onChange(th < -31 ? "employabilite" : th > 31 ? "entrepreneuriat" : "mixte");
  }
  return (
    <div className="stack" style={{ alignItems: "center" }}>
      <svg ref={ref} className="odial" viewBox="0 0 300 200" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag} aria-hidden>
        <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="var(--line)" strokeWidth="16" strokeLinecap="round" />
        <path d="M30 150 A120 120 0 0 1 112 38" fill="none" stroke="#E2000F" strokeWidth="16" strokeLinecap="round" />
        <path d="M188 38 A120 120 0 0 1 270 150" fill="none" stroke="#FFE600" strokeWidth="16" strokeLinecap="round" />
        <g className="nd" style={{ transform: `rotate(${ANG[value] ?? 0}deg)`, opacity: value ? 1 : .35 }}>
          <polygon points="150,40 157,150 143,150" fill="#E2000F" /><circle cx="150" cy="150" r="9" fill="#2B1517" />
        </g>
      </svg>
      <div className="pills" role="radiogroup" aria-label="Parcours">
        {LAB.map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
            className={`btn btn-sm ${value === k ? (k === "employabilite" ? "p-emp" : k === "entrepreneuriat" ? "p-ent" : "p-mix") : ""}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}
