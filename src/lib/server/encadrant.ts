import { redirect } from "@sveltejs/kit";
import { ACTIVITES, type NouvelEvenement } from "./donnees.ts";
import { type Membre } from "./membres.ts";

/** Encadrant soirée, escalade ou canyon. */
export const estEncadrant = (m: Membre) => m.encadrantSoiree || m.encadrantEscalade || m.encadrantCanyon;

/**
 * Espace encadrant : réservé aux membres dont la colonne « Encadrant Soirée », « Encadrant Escalade »
 * ou « Encadrant Canyon » vaut « oui » dans l'onglet Adherents. Les autres reviennent à leur espace.
 * À appeler dans chaque chargement de page et chaque action (les actions ne passent pas par le layout).
 */
export function exigerEncadrant(membre: Membre | null): Membre {
  if (!membre) redirect(303, "/connexion");
  if (!estEncadrant(membre)) redirect(303, "/back-office");
  return membre;
}

/** Activités dont l'encadrant peut sortir le matériel : « Encadrant Canyon » → canyon, « Encadrant Escalade » → escalade. */
export function typesAutorises(membre: Membre): ("canyon" | "escalade")[] {
  return [
    ...(membre.encadrantCanyon ? (["canyon"] as const) : []),
    ...(membre.encadrantEscalade ? (["escalade"] as const) : []),
  ];
}

export const texteDe = (form: FormData, champ: string, max: number) =>
  String(form.get(champ) ?? "")
    .trim()
    .slice(0, max);

/** « AAAA-MM-JJ » qui existe vraiment (pas de 31 février). */
function dateValide(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/**
 * Lit et vérifie le formulaire d'un événement (création ou modification).
 * `activiteActuelle` : à la modification, l'activité déjà notée reste acceptée même hors liste.
 */
export function lireFormulaireEvenement(
  form: FormData,
  membre: Membre,
  activiteActuelle = "",
): { valeurs: NouvelEvenement; erreur: string | null } {
  const valeurs: NouvelEvenement = {
    date: texteDe(form, "date", 10),
    nom: texteDe(form, "nom", 100),
    activite: texteDe(form, "activite", 30),
    lieu: texteDe(form, "lieu", 100),
    niveau: texteDe(form, "niveau", 60),
    places: texteDe(form, "places", 3),
    // Cases cochées, sans doublon ; aucune : la personne connectée.
    encadrant:
      [
        ...new Set(
          [
            ...form.getAll("encadrants").map((v) => String(v)),
          ]
            .map((n) => n.replace(/\s+/g, " ").trim().slice(0, 80))
            .filter(Boolean),
        ),
      ]
        .join(", ")
        .slice(0, 300) || `${membre.prenom} ${membre.nom}`.trim(),
    commentaire: texteDe(form, "commentaire", 500),
    commentairePublic: texteDe(form, "commentairePublic", 500),
    autoLimite: form.get("autoLimite") === "oui",
    dateLimite: texteDe(form, "dateLimite", 10),
    inscription: form.get("inscription") === "oui",
    // Réservé aux encadrants : jamais sur la page d'accueil, même si les deux cases arrivent cochées.
    affichePublic: form.get("affichePublic") === "oui" && form.get("reserveEncadrants") !== "oui",
    reserveEncadrants: form.get("reserveEncadrants") === "oui",
  };
  const activiteOk =
    (ACTIVITES as readonly string[]).includes(valeurs.activite) ||
    (!!activiteActuelle && valeurs.activite === activiteActuelle);
  const erreur = !valeurs.nom
    ? "Indiquez le nom de l’événement."
    : !dateValide(valeurs.date)
      ? "Indiquez une date valide."
      : !activiteOk
        ? "Choisissez une activité."
        : valeurs.places && !/^\d{1,3}$/.test(valeurs.places)
          ? "Le nombre de places doit être un nombre entier."
          : valeurs.dateLimite && !dateValide(valeurs.dateLimite)
            ? "La date limite d’inscription n’est pas valide."
            : valeurs.dateLimite > valeurs.date
              ? "La date limite d’inscription doit être au plus tard le jour de l’événement."
              : null;
  return { valeurs, erreur };
}
