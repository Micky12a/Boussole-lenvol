import { admin } from "@/lib/supabase/admin";
export async function log(actor: string, action: string, target?: string, detail?: object) {
  await admin().from("audit_log").insert({ actor, action, target, detail });
}
