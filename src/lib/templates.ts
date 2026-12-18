import { admin } from "@/lib/supabase/admin";
import { KINDS } from "@/lib/config";

export type Question = { id: string; label: string; type: "text" | "long" | "choice" | "number" | "date" | "check"; options?: string[]; required?: boolean; active: boolean };
export type Section = { id: string; title: string; questions: Question[] };
export type Definition = { sections: Section[] };

const q = (id: string, label: string, type: Question["type"] = "long", extra: Partial<Question> = {}): Question => ({ id, label, type, active: true, ...extra });
const bilan: Section = { id: "bilan", title: "Bilan précédent", questions: [q("avancement", "Avancement des actions décidées"), q("blocages", "Blocages rencontrés")] };
const plan: Section = { id: "plan", title: "Plan d'action", questions: [q("prochaines", "Actions prioritaires d'ici la prochaine séance")] };

export const DEFAULTS: Record<string, Definition> = {
  visio_orientation: { sections: [
    { id: "besoin", title: "Situation et besoin", questions: [q("amene", "Ce qui amène la personne"), q("objectif", "Objectif principal"), q("obstacles", "Obstacles perçus")] },
    { id: "contexte", title: "Contexte", questions: [q("dispo", "Disponibilité hebdomadaire", "text"), q("parcours_prec", "Parcours et expériences précédentes")] },
  ] },
  employabilite: { sections: [bilan,
    { id: "travail", title: "Travail du jour", questions: [q("theme", "Thème abordé", "choice", { options: ["CV", "Lettre de motivation", "Préparation d'entretien", "Recherche d'offres", "Réseau", "Autre"] }), q("fait", "Ce qui a été travaillé")] }, plan] },
  entrepreneuriat: { sections: [bilan,
    { id: "projet", title: "Le projet", questions: [q("etape", "Étape du projet", "choice", { options: ["Idée", "Validation du marché", "Business plan", "Financement", "Lancement", "Croissance"] }), q("travaille", "Points travaillés"), q("ressources", "Chiffres et ressources")] }, plan] },
  mixte: { sections: [bilan,
    { id: "travail", title: "Travail du jour", questions: [q("theme", "Axe abordé", "choice", { options: ["Employabilité", "Entrepreneuriat", "Les deux"] }), q("fait", "Ce qui a été travaillé")] }, plan] },
};

export async function currentTemplate(kind: string): Promise<{ id: string; version: number; definition: Definition }> {
  const db = admin();
  const { data: v } = await db.from("template_versions").select("*").eq("kind", kind).order("version", { ascending: false }).limit(1).maybeSingle();
  if (v) return v as any;
  await db.from("templates").upsert({ kind, name: KINDS[kind] ?? kind });
  const { data } = await db.from("template_versions").insert({ kind, version: 1, definition: DEFAULTS[kind] ?? { sections: [] }, published_by: "système" }).select("*").single();
  return data as any;
}
