"use client";
import { useEffect } from "react";
// Machines modestes : on coupe le flou. Thème : on réapplique le choix mémorisé.
export default function LiteMode() {
  useEffect(() => {
    if ((navigator.hardwareConcurrency ?? 8) <= 4) document.documentElement.dataset.lite = "1";
    try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch {}
  }, []);
  return null;
}
