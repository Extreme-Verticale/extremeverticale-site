import { redirect } from "@sveltejs/kit";
import type { Membre } from "./membres.ts";

/**
 * Espace encadrant : réservé aux membres dont la colonne « Encadrant Soirée », « Encadrant Escalade »
 * ou « Encadrant Canyon » vaut « oui » dans l'onglet Adherents. Les autres reviennent à leur espace.
 * À appeler dans chaque chargement de page et chaque action (les actions ne passent pas par le layout).
 */
export function exigerEncadrant(membre: Membre | null): Membre {
  if (!membre) redirect(303, "/connexion");
  if (
    !membre.encadrantSoiree &&
    !membre.encadrantEscalade &&
    !membre.encadrantCanyon
  )
    redirect(303, "/back-office");
  return membre;
}

export const texteDe = (form: FormData, champ: string, max: number) =>
  String(form.get(champ) ?? "")
    .trim()
    .slice(0, max);
