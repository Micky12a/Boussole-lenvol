import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

async function setPassword(fd: FormData) {
  "use server";
  const pwd = String(fd.get("password"));
  if (pwd.length < 8 || pwd !== String(fd.get("confirm"))) redirect("/bienvenue?e=1");
  const sb = await supabaseServer();
  const { error } = await sb.auth.updateUser({ password: pwd });
  if (error) redirect("/bienvenue?e=1");
  redirect("/admin");
}

export default async function Bienvenue({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?e=lien");
  const { e } = await searchParams;
  return (
    <main className="pub" style={{ maxWidth: 420, paddingTop: "10vh" }}>
      <form action={setPassword} className="card rise stack">
        <h2>Choisissez votre mot de passe</h2>
        {e && <p className="err" role="alert">8 caractères minimum, et les deux saisies doivent être identiques.</p>}
        <label className="field">Nouveau mot de passe<input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
        <label className="field">Confirmation<input name="confirm" type="password" minLength={8} required autoComplete="new-password" /></label>
        <button className="btn btn-red" style={{ justifyContent: "center" }}>Enregistrer et entrer</button>
      </form>
    </main>
  );
}
