export const TZ = "Africa/Porto-Novo";
export const PARCOURS: Record<string, { label: string; cls: string }> = {
  employabilite: { label: "Employabilité", cls: "p-emp" },
  entrepreneuriat: { label: "Entrepreneuriat", cls: "p-ent" },
  mixte: { label: "Mixte", cls: "p-mix" },
};
export const STATUTS: Record<string, { label: string; cls: string }> = {
  a_orienter: { label: "À orienter", cls: "b-y" },
  visio_planifiee: { label: "Visio planifiée", cls: "b-grey" },
  visio_faite: { label: "En attente de décision", cls: "b-grey" },
  actif: { label: "Coaching actif", cls: "b-ok" },
  en_pause: { label: "En pause", cls: "b-grey" },
  termine: { label: "Terminé", cls: "b-grey" },
  non_poursuivi: { label: "Non poursuivi", cls: "b-red" },
};
export const SITUATIONS = ["Étudiant(e)", "Jeune diplômé(e)", "Salarié(e)", "En recherche d'emploi", "Porteur(se) de projet", "Autre"];
export const KINDS: Record<string, string> = {
  visio_orientation: "Visio d'orientation",
  employabilite: "Séance Employabilité",
  entrepreneuriat: "Séance Entrepreneuriat",
  mixte: "Séance Mixte",
};
export const PRE_COACHING = ["a_orienter", "visio_planifiee", "visio_faite"];
