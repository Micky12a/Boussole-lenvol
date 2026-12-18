"use client";
import { useEffect, useState } from "react";
const THEMES: [string, string][] = [["envol", "#E2000F"], ["nuit", "#2B1517"], ["lagune", "#0E8F8A"]];

export default function ThemeSwitcher() {
  const [t, setT] = useState("envol");
  useEffect(() => { try { setT(localStorage.getItem("theme") || "envol"); } catch {} }, []);
  function pick(k: string) {
    setT(k);
    document.documentElement.dataset.theme = k;
    try { localStorage.setItem("theme", k); } catch {}
  }
  return (
    <div className="themes" role="group" aria-label="Thème de couleur">
      {THEMES.map(([k, c]) => <button key={k} type="button" aria-label={`Thème ${k}`} aria-pressed={t === k} className={t === k ? "on" : ""} style={{ background: c }} onClick={() => pick(k)} />)}
    </div>
  );
}
