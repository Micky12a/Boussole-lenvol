import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.log("Usage : node --env-file=.env.local scripts/set-password.mjs email motdepasse(8 caractères min)");
} else {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.auth.admin.listUsers({ perPage: 200 });
  const user = data?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (error || !user) console.log("Compte introuvable :", error?.message ?? email);
  else {
    const r = await db.auth.admin.updateUserById(user.id, { password, email_confirm: true });
    console.log(r.error ? "Échec : " + r.error.message : "Mot de passe défini pour " + email);
  }
}