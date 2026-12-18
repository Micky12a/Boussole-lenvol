"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, requireResponsable, mustSee } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { log } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { currentTemplate } from "@/lib/templates";
import { syncAppointment } from "@/lib/google";
import { SETTING_DEFAULTS } from "@/lib/settings";
import { PARCOURS } from "@/lib/config";
import { toUtc } from "@/lib/format";
import { sendMail, siteUrl, mailLayout } from "@/lib/mail";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/* ---------- Dossiers ---------- */
export async function claimDossier(fd: FormData) {
  const { profile } = await requireUser();
  const id = str(fd, "id"); const db = admin();
  const { data } = await db.from("dossiers").update({ coach_id: profile.id, updated_at: new Date().toISOString() }).eq("id", id).is("coach_id", null).select("id");
  if (!data?.length) redirect("/admin/dossiers?e=pris");
  await db.from("dossier_assignments").insert({ dossier_id: id, coach_id: profile.id, assigned_by: profile.full_name });
  await log(profile.full_name, "dossier_pris_en_charge", id);
  revalidatePath("/admin", "layout");
  redirect(`/admin/dossiers/${id}`);
}

export async function assignDossier(fd: FormData) {
  const { profile } = await requireResponsable();
  const id = str(fd, "id"); const coach = str(fd, "coach_id"); const db = admin();
  const { data: d } = await db.from("dossiers").select("first_name,last_name,ref").eq("id", id).single();
  if (!d || !coach) redirect(`/admin/dossiers/${id}`);
  await db.from("dossiers").update({ coach_id: coach, updated_at: new Date().toISOString() }).eq("id", id);
  await db.from("dossier_assignments").insert({ dossier_id: id, coach_id: coach, assigned_by: profile.full_name });
  if (coach !== profile.id) await notify([coach], "dossier", "Dossier réaffecté", `${d.first_name} ${d.last_name} vous est confié.`, `/admin/dossiers/${id}`);
  await log(profile.full_name, "dossier_affecte", d.ref, { coach });
  revalidatePath("/admin", "layout");
  redirect(`/admin/dossiers/${id}`);
}

export async function setDossierStatus(fd: FormData) {
  const { sb, profile } = await requireUser();
  const id = str(fd, "id"); const status = str(fd, "status");
  const d = await mustSee(sb, id);
  const ok = (d.status === "actif" && ["en_pause", "termine"].includes(status)) || (d.status === "en_pause" && ["actif", "termine"].includes(status));
  if (!ok) redirect(`/admin/dossiers/${id}`);
  await admin().from("dossiers").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  await log(profile.full_name, "statut_dossier", d.ref, { status });
  revalidatePath(`/admin/dossiers/${id}`);
}

/* ---------- Séances ---------- */
export async function saveSeance(fd: FormData) {
  const { sb, profile } = await requireUser();
  const dossierId = str(fd, "dossier_id"); const kind = str(fd, "kind"); const rdvId = str(fd, "rdv_id");
  const d = await mustSee(sb, dossierId);
  let payload: any = {};
  try { payload = JSON.parse(String(fd.get("payload"))); } catch { redirect(`/admin/dossiers/${dossierId}/seance?kind=${kind}&e=1`); }

  const tpl = await currentTemplate(kind);
  const answers: any[] = [];
  for (const s of tpl.definition.sections) for (const q of s.questions) {
    if (!q.active) continue;
    const v = payload.answers?.[q.id];
    if (v === undefined || v === "" || v === false) continue;
    answers.push({ id: q.id, section: s.title, label: q.label, type: q.type, value: v }); // le libellé est conservé tel que posé
  }
  const actions = (Array.isArray(payload.actions) ? payload.actions : []).map((t: any) => String(t).trim()).filter(Boolean).slice(0, 20).map((text: string) => ({ text, done: false }));
  const db = admin(); const now = new Date().toISOString();
  const ins = await db.from("seances").insert({
    dossier_id: dossierId, coach_id: profile.id, kind, template_version_id: tpl.id, answers,
    key_points: String(payload.key_points ?? "").slice(0, 6000), actions, appointment_id: rdvId || null,
  });
  if (ins.error) redirect(`/admin/dossiers/${dossierId}/seance?kind=${kind}&e=1`);

  const upd: Record<string, any> = { last_session_at: now, updated_at: now };
  if (kind === "visio_orientation" && payload.cadrage) {
    const c = payload.cadrage;
    if (PARCOURS[c.parcours]) upd.parcours = c.parcours;
    upd.duration_months = Number(c.duration_months) || null; upd.sessions_planned = Number(c.sessions_planned) || null;
    upd.cost_estimate = String(c.cost_estimate ?? "").slice(0, 300) || null; upd.objective = String(c.objective ?? "").slice(0, 1500) || null;
    if (c.outcome === "valide" && upd.parcours) {
      upd.status = "actif"; upd.start_date = d.start_date ?? now.slice(0, 10);
      if (!d.coach_id) { upd.coach_id = profile.id; await db.from("dossier_assignments").insert({ dossier_id: dossierId, coach_id: profile.id, assigned_by: profile.full_name }); }
      await notify("responsables", "dossier", "Coaching validé", `${d.first_name} ${d.last_name} démarre un parcours ${PARCOURS[upd.parcours].label}.`, `/admin/dossiers/${dossierId}`);
    } else if (c.outcome === "non_poursuivi") { upd.status = "non_poursuivi"; upd.closed_reason = "Décidé à l'issue de la visio"; }
    else if (c.outcome === "reporter") upd.status = "a_orienter";
    else upd.status = "visio_faite";
  }
  await db.from("dossiers").update(upd).eq("id", dossierId);
  if (rdvId) { await db.from("appointments").update({ status: "effectue" }).eq("id", rdvId); await syncAppointment(rdvId); }
  await log(profile.full_name, "seance_enregistree", d.ref, { kind });
  revalidatePath("/admin", "layout");
  redirect(`/admin/dossiers/${dossierId}?ok=seance`);
}

export async function toggleAction(fd: FormData) {
  const { sb } = await requireUser();
  const id = str(fd, "id"); const i = Number(str(fd, "i"));
  const { data: s } = await sb.from("seances").select("actions,dossier_id").eq("id", id).maybeSingle(); // la base filtre l'accès
  if (!s) return;
  const actions = (s.actions as any[]).map((a, k) => (k === i ? { ...a, done: !a.done } : a));
  await admin().from("seances").update({ actions }).eq("id", id);
  revalidatePath(`/admin/dossiers/${s.dossier_id}`);
}

/* ---------- Documents du dossier ---------- */
export async function addDoc(fd: FormData) {
  const { sb, profile } = await requireUser();
  const id = str(fd, "dossier_id"); const kind = str(fd, "kind"); const title = str(fd, "title");
  await mustSee(sb, id);
  if (!["note", "lien"].includes(kind) || !title) redirect(`/admin/dossiers/${id}`);
  await admin().from("dossier_docs").insert({ dossier_id: id, kind, title, body: str(fd, "body").slice(0, 8000), added_by: profile.full_name });
  revalidatePath(`/admin/dossiers/${id}`);
}

export async function uploadDoc(fd: FormData) {
  const { sb, profile } = await requireUser();
  const id = str(fd, "dossier_id"); const f = fd.get("file");
  await mustSee(sb, id);
  if (!(f instanceof File) || f.size === 0 || f.size > 4 * 1024 * 1024) redirect(`/admin/dossiers/${id}?e=fichier`);
  const db = admin(); const path = `${id}/${Date.now()}-${f.name.replace(/[^\w.-]/g, "_")}`;
  const up = await db.storage.from("dossiers").upload(path, f, { contentType: f.type });
  if (up.error) redirect(`/admin/dossiers/${id}?e=fichier`);
  await db.from("dossier_docs").insert({ dossier_id: id, kind: "fichier", title: str(fd, "title") || f.name, storage_path: path, added_by: profile.full_name });
  revalidatePath(`/admin/dossiers/${id}`);
}

export async function deleteDoc(fd: FormData) {
  const { sb, profile } = await requireUser();
  const docId = str(fd, "id");
  const { data: doc } = await sb.from("dossier_docs").select("*").eq("id", docId).maybeSingle();
  if (!doc || (doc.added_by !== profile.full_name && profile.role !== "responsable")) return;
  const db = admin();
  if (doc.storage_path) await db.storage.from("dossiers").remove([doc.storage_path]);
  await db.from("dossier_docs").delete().eq("id", docId);
  revalidatePath(`/admin/dossiers/${doc.dossier_id}`);
}

/* ---------- Agenda ---------- */
async function overlaps(coach: string, start: Date, end: Date, ignore?: string) {
  let q = admin().from("appointments").select("id").eq("coach_id", coach).eq("status", "planifie").lt("starts_at", end.toISOString()).gt("ends_at", start.toISOString());
  if (ignore) q = q.neq("id", ignore);
  const { data } = await q;
  return (data ?? []).length > 0;
}

export async function createRdv(fd: FormData) {
  const { sb, profile } = await requireUser();
  const dossierId = str(fd, "dossier_id"); const kind = str(fd, "kind") === "visio_orientation" ? "visio_orientation" : "seance";
  const coach = profile.role === "responsable" && str(fd, "coach_id") ? str(fd, "coach_id") : profile.id;
  const date = str(fd, "date"); const time = str(fd, "time"); const mins = Math.min(240, Math.max(15, Number(str(fd, "minutes")) || 45));
  function back(e: string): never { redirect(`/admin/agenda?e=${e}&dossier=${dossierId}`); }
  if (!dossierId || !date || !time) back("champs");
  const d = await mustSee(sb, dossierId);
  const start = toUtc(date, time); const end = new Date(start.getTime() + mins * 60e3);
  if (isNaN(start.getTime())) back("champs");
  if (await overlaps(coach, start, end)) back("conflit");
  const db = admin();
  const { data: a } = await db.from("appointments").insert({ kind, dossier_id: dossierId, coach_id: coach, starts_at: start.toISOString(), ends_at: end.toISOString(), link: str(fd, "link") || null, created_by: profile.full_name }).select("id").single();
  if (!a) back("erreur");
  const upd: Record<string, any> = {};
  if (kind === "visio_orientation" && d.status === "a_orienter") upd.status = "visio_planifiee";
  if (!d.coach_id) { upd.coach_id = coach; await db.from("dossier_assignments").insert({ dossier_id: dossierId, coach_id: coach, assigned_by: profile.full_name }); }
  if (Object.keys(upd).length) await db.from("dossiers").update(upd).eq("id", dossierId);
  if (coach !== profile.id) await notify([coach], "rdv", "Nouveau rendez-vous", `${d.first_name} ${d.last_name} · ${date} à ${time}`, "/admin/agenda");
  await syncAppointment(a.id);
  await log(profile.full_name, "rdv_cree", d.ref, { date, time });
  revalidatePath("/admin", "layout");
  redirect("/admin/agenda");
}

export async function moveRdv(fd: FormData) {
  const { profile } = await requireUser();
  const id = str(fd, "id"); const db = admin();
  const { data: a } = await db.from("appointments").select("*").eq("id", id).maybeSingle();
  if (!a || (a.coach_id !== profile.id && profile.role !== "responsable")) redirect("/admin/agenda");
  const start = toUtc(str(fd, "date"), str(fd, "time")); const mins = (new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 60e3;
  const end = new Date(start.getTime() + mins * 60e3);
  if (isNaN(start.getTime()) || (await overlaps(a.coach_id, start, end, id))) redirect(`/admin/agenda?rdv=${id}&e=conflit`);
  await db.from("appointments").update({ starts_at: start.toISOString(), ends_at: end.toISOString(), status: "planifie", reminded_at: null }).eq("id", id);
  await syncAppointment(id);
  await log(profile.full_name, "rdv_deplace", id);
  revalidatePath("/admin/agenda");
  redirect("/admin/agenda");
}

export async function setRdvStatus(fd: FormData) {
  const { profile } = await requireUser();
  const id = str(fd, "id"); const status = str(fd, "status"); const db = admin();
  if (!["effectue", "reporte", "absent", "annule"].includes(status)) return;
  const { data: a } = await db.from("appointments").select("coach_id,dossier_id,kind").eq("id", id).maybeSingle();
  if (!a || (a.coach_id !== profile.id && profile.role !== "responsable")) return;
  await db.from("appointments").update({ status }).eq("id", id);
  if (status === "annule" && a.kind === "visio_orientation" && a.dossier_id) await db.from("dossiers").update({ status: "a_orienter" }).eq("id", a.dossier_id).eq("status", "visio_planifiee");
  await syncAppointment(id);
  await log(profile.full_name, "rdv_statut", id, { status });
  revalidatePath("/admin", "layout");
  redirect("/admin/agenda");
}

/* ---------- Bloc-notes personnel ---------- */
export async function createNote(): Promise<{ id: string }> {
  const { profile } = await requireUser();
  const { data } = await admin().from("coach_notes").insert({ owner_id: profile.id, title: "Nouvelle note", body: "" }).select("id").single();
  return { id: data!.id };
}
export async function saveNote(id: string, title: string, body: string) {
  const { profile } = await requireUser();
  await admin().from("coach_notes").update({ title: title.slice(0, 120) || "Sans titre", body: body.slice(0, 60000), updated_at: new Date().toISOString() }).eq("id", id).eq("owner_id", profile.id);
}
export async function deleteNote(id: string) {
  const { profile } = await requireUser();
  await admin().from("coach_notes").delete().eq("id", id).eq("owner_id", profile.id);
}

/* ---------- Équipe ---------- */
export async function inviteCoach(fd: FormData) {
  const { profile } = await requireResponsable();
  const email = str(fd, "email").toLowerCase(); const name = str(fd, "full_name"); const role = str(fd, "role") === "responsable" ? "responsable" : "coach";
  if (!email || !name) redirect("/admin/equipe?e=champs");
  const db = admin();
  // Lien d'invitation généré par Supabase, mais l'e-mail part par Resend
  let link = await db.auth.admin.generateLink({ type: "invite", email, options: { data: { full_name: name } } });
  let kind = "invite";
  if (link.error) { // compte déjà créé (invitation renvoyée) : lien de choix de mot de passe
    link = await db.auth.admin.generateLink({ type: "recovery", email }) as any; kind = "recovery";
  }
  const user = link.data?.user; const hashed = link.data?.properties?.hashed_token;
  if (link.error || !user || !hashed) redirect("/admin/equipe?e=invitation");
  await db.from("profiles").upsert({ id: user.id, full_name: name, email, role, active: true });
  const href = `${await siteUrl()}/auth/confirm?token_hash=${hashed}&type=${kind}`;
  const sent = await sendMail(email, "Votre accès à Boussole",
    mailLayout(`Bienvenue ${name}`, "<p>Vous avez été invité(e) à rejoindre Boussole, l'outil de suivi des coachs de l'envol. Choisissez votre mot de passe pour entrer.</p>", { href, label: "Choisir mon mot de passe" }));
  if (!sent) redirect("/admin/equipe?e=mail");
  await log(profile.full_name, "invitation_envoyee", email, { role });
  revalidatePath("/admin/equipe");
  redirect("/admin/equipe?ok=1");
}

export async function toggleProfile(fd: FormData) {
  const { profile } = await requireResponsable();
  const id = str(fd, "id");
  if (id === profile.id) return;
  await admin().from("profiles").update({ active: str(fd, "active") === "1" }).eq("id", id);
  await log(profile.full_name, "compte_modifie", id, { active: str(fd, "active") });
  revalidatePath("/admin/equipe");
}

/* ---------- Trames, retours, paramètres ---------- */
export async function publishTemplate(fd: FormData) {
  const { profile } = await requireResponsable();
  const kind = str(fd, "kind");
  let def: any; try { def = JSON.parse(String(fd.get("definition"))); } catch { redirect(`/admin/trames/${kind}?e=1`); }
  if (!def?.sections?.length) redirect(`/admin/trames/${kind}?e=1`);
  const cur = await currentTemplate(kind); const db = admin();
  if (JSON.stringify(cur.definition) !== JSON.stringify(def)) {
    await db.from("template_versions").insert({ kind, version: cur.version + 1, definition: def, published_by: profile.full_name });
    await log(profile.full_name, "trame_publiee", kind, { version: cur.version + 1 });
  }
  revalidatePath("/admin/trames");
  redirect(`/admin/trames/${kind}?ok=1`);
}

export async function sendFeedback(fd: FormData) {
  const { profile } = await requireUser();
  const message = str(fd, "message");
  if (!message) return;
  await admin().from("feedback").insert({ user_id: profile.id, user_name: profile.full_name, kind: str(fd, "kind") || "remarque", message: message.slice(0, 3000), page: str(fd, "page").slice(0, 300) });
  await notify("responsables", "retour", "Retour testeur", `${profile.full_name} : ${message.slice(0, 90)}`, "/admin/retours");
}

export async function setFeedbackStatus(fd: FormData) {
  await requireResponsable();
  await admin().from("feedback").update({ status: str(fd, "status") }).eq("id", str(fd, "id"));
  revalidatePath("/admin/retours");
}

export async function saveSettings(fd: FormData) {
  const { profile } = await requireResponsable();
  const rows = (Object.keys(SETTING_DEFAULTS) as (keyof typeof SETTING_DEFAULTS)[]).map((key) => ({ key, value: String(fd.get(key) ?? SETTING_DEFAULTS[key]) }));
  const db = admin();
  await db.from("settings").upsert(rows);
  await db.from("google_connection").update({ calendar_id: String(fd.get("calendar_id") || "primary") }).eq("id", 1);
  await log(profile.full_name, "parametres_modifies");
  redirect("/admin/parametres?ok=1");
}

export async function disconnectGoogle() {
  const { profile } = await requireResponsable();
  await admin().from("google_connection").delete().eq("id", 1);
  await log(profile.full_name, "google_deconnecte");
  redirect("/admin/parametres");
}

export async function logout() {
  const { supabaseServer } = await import("@/lib/supabase/server");
  await (await supabaseServer()).auth.signOut();
  redirect("/login");
}
