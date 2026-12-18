import { Resend } from "resend";
import { headers } from "next/headers";

// Envoie un e-mail via Resend. Retourne true si Resend a accepté le message.
export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) { console.error("mail: RESEND_API_KEY manquante"); return false; }
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.MAIL_FROM || "Boussole <onboarding@resend.dev>",
      to, subject, html, replyTo: process.env.MAIL_REPLY_TO || undefined,
    });
    if (error) { console.error("mail", error); return false; }
    return true;
  } catch (e) { console.error("mail", e); return false; }
}

// Adresse publique de l'application (pour construire les liens des e-mails)
export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// Gabarit commun des e-mails
export function mailLayout(title: string, body: string, button?: { href: string; label: string }) {
  return `<div style="background:#FFF7E8;padding:24px;font-family:Arial,sans-serif;color:#1A1214">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px">
<p style="margin:0 0 4px;font-size:22px;font-weight:800;color:#E2000F">Boussole</p>
<p style="margin:0 0 20px;font-size:11px;letter-spacing:.08em;text-transform:uppercase">L'envol</p>
<h2 style="margin:0 0 12px;font-size:18px">${title}</h2>
<div style="font-size:15px;line-height:1.55">${body}</div>
${button ? `<p style="margin:24px 0"><a href="${button.href}" style="background:#1A1214;color:#fff;padding:12px 22px;border-radius:99px;text-decoration:none;font-weight:700">${button.label}</a></p>
<p style="font-size:12px;color:#777">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>${button.href}</p>` : ""}
</div></div>`;
}