import { admin } from "@/lib/supabase/admin";
export const SETTING_DEFAULTS = {
  org_name: "L'envol",
  payment_instructions: "Pour régler, vous recevrez un numéro de dépôt, ou vous pouvez payer directement sur place.",
  calendar_id: "primary",
};
export type Settings = typeof SETTING_DEFAULTS;
export async function getSettings(): Promise<Settings> {
  const { data } = await admin().from("settings").select("key,value");
  return { ...SETTING_DEFAULTS, ...Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value])) };
}
