"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

type N = { id: string; title: string; body: string | null; href: string | null; read_at: string | null; created_at: string };

export default function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<N[]>([]);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState<N | null>(null);
  const known = useRef<Set<string> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/notifications", { cache: "no-store" });
    if (!r.ok) return;
    const j = await r.json();
    if (known.current) { const fresh = (j.items as N[]).find((n) => !n.read_at && !known.current!.has(n.id)); if (fresh) { setToast(fresh); setTimeout(() => setToast(null), 6000); } }
    known.current = new Set((j.items as N[]).map((n) => n.id));
    setItems(j.items); setUnread(j.unread);
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(load, 60000);
    const onFocus = () => load();
    addEventListener("focus", onFocus);
    // Temps réel : une nouvelle notification déclenche un rechargement immédiat (le rechargement périodique prend le relais si besoin)
    const sb = supabaseBrowser();
    const ch = sb.channel(`notifs-${userId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => load()).subscribe();
    return () => { clearInterval(poll); removeEventListener("focus", onFocus); sb.removeChannel(ch); };
  }, [load, userId]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    addEventListener("mousedown", h);
    return () => removeEventListener("mousedown", h);
  }, []);

  async function read(id?: string) {
    await fetch("/api/notifications", { method: "POST", body: JSON.stringify({ id }) });
    load();
  }
  const open_ = async (n: N) => { setOpen(false); setToast(null); if (!n.read_at) await read(n.id); if (n.href) router.push(n.href); };

  return (
    <div ref={box} style={{ position: "relative" }}>
      <button type="button" className="bell" aria-label={`Notifications${unread ? `, ${unread} non lues` : ""}`} onClick={() => setOpen((o) => !o)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>
        {unread > 0 && <b key={unread}>{unread > 9 ? "9+" : unread}</b>}
      </button>
      {open && (
        <div className="glass drop" role="dialog" aria-label="Notifications">
          <div className="item" style={{ padding: "4px 8px" }}><h3>Notifications</h3>{unread > 0 && <button className="btn btn-sm" onClick={() => read()}>Tout marquer comme lu</button>}</div>
          {items.length === 0 && <p className="note" style={{ padding: 12 }}>Rien pour l'instant.</p>}
          {items.map((n) => (
            <button key={n.id} className={`nitem ${n.read_at ? "" : "unread"}`} onClick={() => open_(n)}>
              <b>{n.title}</b>{n.body && <><br /><span className="note">{n.body}</span></>}
            </button>
          ))}
        </div>
      )}
      {toast && <button className="glass toast nitem unread" onClick={() => open_(toast)}><b>{toast.title}</b>{toast.body && <><br /><span className="note">{toast.body}</span></>}</button>}
    </div>
  );
}
