import { Resend } from "resend";

export async function sendMail(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY) return;
  try {
    await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.MAIL_FROM ?? "L'envol <onboarding@resend.dev>",
      to, subject, html, replyTo: process.env.MAIL_REPLY_TO,
    });
  } catch (e) { console.error("mail", e); }
}
