// Cadran de progression : graduations = séances prévues, aiguille = avancement
export default function Dial({ done, planned, parcours, dark }: { done: number; planned: number; parcours?: string | null; dark?: boolean }) {
  const total = Math.max(planned, done, 1);
  const pct = Math.min(1, done / total);
  const color = parcours === "entrepreneuriat" ? "#FFE600" : "#E2000F";
  const ticks = Array.from({ length: Math.min(total, 36) }, (_, i) => {
    const a = (-135 + (i / Math.max(Math.min(total, 36) - 1, 1)) * 270) * (Math.PI / 180);
    const x = (r: number) => 100 + r * Math.sin(a), y = (r: number) => 100 - r * Math.cos(a);
    return <line key={i} x1={x(74)} y1={y(74)} x2={x(88)} y2={y(88)} strokeWidth="4" strokeLinecap="round" stroke={i < done ? color : dark ? "rgba(255,255,255,.28)" : "rgba(120,100,100,.28)"} />;
  });
  return (
    <div className={`dial ${dark ? "dk" : ""}`} role="img" aria-label={`${done} séance(s) sur ${planned || "?"} prévues`}>
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="62" fill={dark ? "rgba(255,255,255,.06)" : "var(--paper)"} stroke={dark ? "rgba(255,255,255,.2)" : "var(--line)"} />
        {ticks}
        <g className="needle" style={{ ["--a" as any]: `${-135 + pct * 270}deg` }}>
          <polygon points="100,34 106,100 94,100" fill="#E2000F" /><polygon points="100,166 106,100 94,100" fill="#FFE600" />
        </g>
        <circle cx="100" cy="100" r="7" fill={dark ? "#fff" : "#1A1214"} />
      </svg>
      <div className="pct">{done}<small style={{ fontSize: ".9rem", opacity: .6 }}> / {planned || "?"}</small></div>
    </div>
  );
}
