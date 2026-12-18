import { admin } from "@/lib/supabase/admin";
import { TZ } from "@/lib/config";

const API = "https://www.googleapis.com/calendar/v3";
export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function authUrl(redirectUri: string, state: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri, response_type: "code", access_type: "offline", prompt: "consent", state,
    scope: "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy email",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function exchangeCode(code: string, redirectUri: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri, grant_type: "authorization_code" }),
  });
  const j = await res.json();
  if (!res.ok || !j.refresh_token) throw new Error(j.error_description || "Pas de jeton de rafraîchissement");
  const me = await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${j.access_token}` } })).json();
  return { refresh: j.refresh_token as string, email: (me.email as string) ?? null };
}

async function connection() {
  const { data: c } = await admin().from("google_connection").select("*").eq("id", 1).maybeSingle();
  if (!c || !googleConfigured()) return null;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: c.refresh_token, grant_type: "refresh_token" }),
  });
  const j = await res.json();
  if (!res.ok) { await admin().from("google_connection").update({ last_error: j.error_description || j.error }).eq("id", 1); return null; }
  return { token: j.access_token as string, cal: c.calendar_id as string };
}

// Rendez-vous Boussole → événement dans l'agenda principal (création, mise à jour, suppression)
export async function syncAppointment(id: string) {
  const db = admin();
  const conn = await connection();
  if (!conn) return;
  const { data: a } = await db.from("appointments").select("*, dossiers(first_name,last_name,ref), profiles(full_name,email)").eq("id", id).maybeSingle();
  if (!a) return;
  const base = `${API}/calendars/${encodeURIComponent(conn.cal)}/events`;
  const call = (method: string, url: string, body?: object) =>
    fetch(url, { method, headers: { Authorization: `Bearer ${conn.token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  try {
    if (a.status === "annule") {
      if (a.google_event_id) await call("DELETE", `${base}/${a.google_event_id}?sendUpdates=none`);
      await db.from("appointments").update({ google_event_id: null }).eq("id", id);
    } else {
      const d = a.dossiers ?? {}; const p = a.profiles ?? {};
      const body = {
        summary: `${a.kind === "visio_orientation" ? "Visio d'orientation" : "Séance de coaching"} · ${d.first_name ?? ""} ${d.last_name ?? ""}`.trim(),
        description: `Dossier ${d.ref ?? ""}\nCoach : ${p.full_name ?? ""}${a.link ? `\nLien visio : ${a.link}` : ""}\nStatut : ${a.status}`,
        location: a.link ?? undefined,
        start: { dateTime: a.starts_at, timeZone: TZ }, end: { dateTime: a.ends_at, timeZone: TZ },
        attendees: p.email ? [{ email: p.email }] : [],
      };
      const res = a.google_event_id ? await call("PATCH", `${base}/${a.google_event_id}?sendUpdates=none`, body) : await call("POST", `${base}?sendUpdates=none`, body);
      if (!res.ok) throw new Error(await res.text());
      const ev = await res.json();
      if (!a.google_event_id) await db.from("appointments").update({ google_event_id: ev.id }).eq("id", id);
    }
    await db.from("google_connection").update({ last_sync_at: new Date().toISOString(), last_error: null }).eq("id", 1);
  } catch (e: any) {
    await db.from("google_connection").update({ last_error: String(e.message ?? e).slice(0, 300) }).eq("id", 1);
  }
}

// Plages déjà occupées dans l'agenda principal
export async function busy(from: Date, to: Date): Promise<{ start: string; end: string }[]> {
  const conn = await connection();
  if (!conn) return [];
  try {
    const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
      method: "POST", headers: { Authorization: `Bearer ${conn.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: TZ, items: [{ id: conn.cal }] }),
    });
    const j = await res.json();
    return j.calendars?.[conn.cal]?.busy ?? [];
  } catch { return []; }
}
