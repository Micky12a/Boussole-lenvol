"use server";
import { z } from "zod";
import { admin } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/mail";
import { notify } from "@/lib/notify";
import { log } from "@/lib/audit";

const schema = z.object({
  first_name: z.string().trim().min(2), last_name: z.string().trim().min(2),
  phone: z.string().trim().min(8), email: z.string().trim().email(),
  situation: z.string().optional(), project_text: z.string().max(4000).optional(),
  orientation_pressentie: z.string().optional(), availability: z.string().max(1500).optional(),
  consent: z.literal("on"),
});

// Formulaire public d'orientation : crée le dossier en « À orienter »
export async function submitOrientation(fd: FormData): Promise<{ error: string } | { ok: true }> {
  if (String(fd.get("website") || "")) return { ok: true }; // piège anti-robot
  const started = Number(fd.get("started") || 0);
  if (started && Date.now() - started < 4000) return { error: "Merci de relire votre message avant de l'envoyer." };
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Vérifiez les champs et cochez l'accord de traitement des données." };

  const db = admin();
  const digits = p.data.phone.replace(/\D/g, "");
  const { data: same } = await db.from("dossiers").select("id,phone").not("status", "in", "(termine,non_poursuivi)").gte("created_at", new Date(Date.now() - 60 * 86400e3).toISOString());
  if ((same ?? []).some((d: any) => d.phone.replace(/\D/g, "") === digits)) return { ok: true }; // doublon : on ne recrée pas

  const ref = "BSL-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const { consent: _c, ...rest } = p.data;
  const { data: d, error } = await db.from("dossiers").insert({ ref, ...rest, consent_at: new Date().toISOString() }).select("id").single();
  if (error || !d) return { error: "Une erreur est survenue. Réessayez dans un instant." };

  await log("formulaire public", "prospect_cree", ref);
  await notify("responsables", "prospect", "Nouveau prospect", `${p.data.first_name} ${p.data.last_name} attend une visio d'orientation.`, "/admin/dossiers");
  await sendMail(p.data.email, "Nous avons bien reçu votre demande",
    `<p>Bonjour ${p.data.first_name},</p><p>Votre demande d'orientation (<b>${ref}</b>) a bien été reçue. Un conseiller vous contactera pour fixer une visioconférence d'orientation.</p><p>L'équipe L'envol</p>`);
  return { ok: true };
}
