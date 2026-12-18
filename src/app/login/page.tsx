import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

async function login(fd: FormData) {
  "use server";
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
  if (error) redirect("/login?e=1");
  redirect("/admin");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="pub" style={{ maxWidth: 420, paddingTop: "10vh" }}>
      <form action={login} className="card rise stack">
        <div className="logo" style={{ width: 140, margin: "0 auto" }}><Image src="/logo.png" alt="Boussole · L'envol" width={560} height={560} /></div>
        <h2 style={{ textAlign: "center" }}>Espace des coachs</h2>
        {e && <p className="err" role="alert">{e === "acces" ? "Ce compte n'a pas accès à Boussole." : e === "lien" ? "Ce lien est expiré ou déjà utilisé. Cliquez sur « Mot de passe oublié ? » pour en recevoir un nouveau." : "E-mail ou mot de passe incorrect."}</p>}
        <label className="field">E-mail<input name="email" type="email" required autoComplete="username" /></label>
        <label className="field">Mot de passe<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn btn-red" style={{ justifyContent: "center" }}>Se connecter</button>
        <Link href="/mot-de-passe-oublie" className="note" style={{ textAlign: "center" }}>Mot de passe oublié ?</Link>
      </form>
    </main>
  );
}
