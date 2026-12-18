import { admin } from "@/lib/supabase/admin";
import { sendMail, siteUrl, mailLayout } from "@/lib/mail";

async function reset(fd: FormData) {
  "use server";
  const email = String(fd.get("email")).trim().toLowerCase();
  if (!email) return;
  // Même réponse que le compte existe ou non (pas d'indice pour un curieux)
  const { data, error } = await admin().auth.admin.generateLink({ type: "recovery", email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) return;
  const href = `${await siteUrl()}/auth/confirm?token_hash=${hashed}&type=recovery`;
  await sendMail(email, "Réinitialisation de votre mot de passe Boussole",
    mailLayout("Nouveau mot de passe", "<p>Vous avez demandé à changer votre mot de passe. Si ce n'est pas vous, ignorez ce message.</p>", { href, label: "Choisir un nouveau mot de passe" }));
}

export default function Oubli() {
  return (
    <main className="pub" style={{ maxWidth: 420, paddingTop: "10vh" }}>
      <form action={reset} className="card stack">
        <h2>Mot de passe oublié</h2>
        <p className="note">Saisissez votre e-mail : si le compte existe, vous recevrez un lien pour choisir un nouveau mot de passe.</p>
        <label className="field">E-mail<input name="email" type="email" required /></label>
        <button className="btn btn-red" style={{ justifyContent: "center" }}>Envoyer le lien</button>
      </form>
    </main>
  );
}