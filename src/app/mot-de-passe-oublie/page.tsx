import { supabaseServer } from "@/lib/supabase/server";

async function reset(fd: FormData) {
  "use server";
  const sb = await supabaseServer();
  await sb.auth.resetPasswordForEmail(String(fd.get("email")));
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
