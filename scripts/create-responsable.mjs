// Usage : node --env-file=.env.local scripts/create-responsable.mjs email motdepasse "Nom Prénom"
import { createClient } from "@supabase/supabase-js";

async function main() {
  const [email, password, ...n] = process.argv.slice(2);
  const name = n.join(" ");
  if (!email || !password || !name) { console.log('Usage : node --env-file=.env.local scripts/create-responsable.mjs email motdepasse "Nom Prénom"'); return; }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  let user;
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.data?.user) user = created.data.user;
  else {
    const list = await db.auth.admin.listUsers({ perPage: 1000 });
    user = list.data?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!user) { console.error("Création impossible :", created.error?.message); process.exitCode = 1; return; }
    console.log("Le compte existait déjà, on le réutilise.");
  }
  const r = await db.from("profiles").upsert({ id: user.id, full_name: name, email, role: "responsable", active: true });
  if (r.error) { console.error("Profil impossible :", r.error.message); process.exitCode = 1; return; }
  console.log("Responsable prêt :", email);
}
main();
