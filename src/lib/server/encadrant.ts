import { fail, redirect } from "@sveltejs/kit";
import { ACTIVITES, type NouvelEvenement, type Sortie } from "./donnees.ts";
import {
  CONFIE,
  confierMateriel,
  participants,
  piecesDe,
  typeDeSortie,
  type ChoixMateriel,
} from "./inscriptions.ts";
import { CHOIX_TAILLE_COMBI, type Membre } from "./membres.ts";
import { lireFeuille } from "./sheets.ts";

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

/** Activités dont l'encadrant peut sortir le matériel : « Encadrant Canyon » → canyon, « Encadrant Escalade » → escalade. */
export function typesAutorises(membre: Membre): ("canyon" | "escalade")[] {
  return [
    ...(membre.encadrantCanyon ? (["canyon"] as const) : []),
    ...(membre.encadrantEscalade ? (["escalade"] as const) : []),
  ];
}

/** Catégories des onglets « Matériel canyon » / « Matériel escalade » → pièces du formulaire. */
const CATEGORIES: Record<"canyon" | "escalade", Record<string, string>> = {
  canyon: {
    combinaison: "combinaison",
    casque: "casque",
    baudrier: "baudrierCanyon",
    bidon: "bidon",
    sac: "sac",
  },
  escalade: {
    casque: "casque",
    baudrier: "baudrierEscalade",
    longe: "longe",
    "assureur + mousqueton": "descendeur",
  },
};

/**
 * Numéros du matériel (« EV 1 », « EV 2 »…) par pièce, lus dans « Matériel canyon » ou « Matériel escalade ».
 * Une pièce sans numéro reste une case à cocher. Renvoie {} si l'onglet est illisible.
 */
export async function numerosMateriel(type: "canyon" | "escalade"): Promise<Record<string, string[]>> {
  try {
    const lignes = await lireFeuille(type === "canyon" ? "materielCanyon" : "materielEscalade");
    const res: Record<string, string[]> = {};
    for (const l of lignes) {
      const piece = CATEGORIES[type][(l.categorie ?? "").trim().toLowerCase()];
      const numero = (l.numero ?? "").trim();
      if (piece && numero) (res[piece] ??= []).push(numero);
    }
    return res;
  } catch (e) {
    console.error(`Matériel ${type} : lecture impossible`, e);
    return {};
  }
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
    // Cases cochées + « Autres encadrants » (texte libre, séparés par des virgules), sans doublon.
    encadrant:
      [
        ...new Set(
          [
            ...form.getAll("encadrants").map((v) => String(v)),
            ...texteDe(form, "encadrantsAutres", 200).split(","),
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
    inscription: form.get("inscription") === "oui",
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
          : null;
  return { valeurs, erreur };
}

/**
 * Enregistre le matériel confié et rendu d'un participant (formulaire « Gérer les sorties matériel »),
 * dans les colonnes « Confié – … » et « Rendu – … » de « Log Événements ».
 */
export async function enregistrerMateriel(form: FormData, sortie: Sortie | null, membre: Membre) {
  const email = texteDe(form, "email", 200);
  const type = sortie ? typeDeSortie(sortie.activite) : null;
  if (!sortie || !type)
    return fail(404, { confie: { email, erreur: "Événement introuvable." } });
  // Un encadrant canyon ne sort pas de matériel d'escalade, et inversement.
  if (!typesAutorises(membre).includes(type)) {
    return fail(403, {
      confie: {
        email,
        erreur: `Seuls les encadrants ${type} peuvent sortir ce matériel.`,
      },
    });
  }
  const numeros = await numerosMateriel(type);
  const inscrits = await participants(sortie);
  const personne = inscrits.find((p) => p.email === email.toLowerCase());
  if (!personne) {
    return fail(404, {
      confie: { email, erreur: "Cette personne n’est pas inscrite à l’événement." },
    });
  }
  const confie: ChoixMateriel = {};
  const rendu: ChoixMateriel = {};
  for (const { piece } of piecesDe(type)) {
    const valeur = texteDe(form, piece, 10);
    // Rendu : on garde une valeur déjà notée, sinon « Oui ».
    rendu[piece] =
      texteDe(form, `rendu_${piece}`, 3) === "oui"
        ? personne.rendu[piece] || CONFIE
        : "";
    if (piece === "tailleCombi") {
      if (valeur && !(CHOIX_TAILLE_COMBI as readonly string[]).includes(valeur)) {
        return fail(400, { confie: { email, erreur: "Taille non valide." } });
      }
      confie[piece] = valeur;
    } else if (numeros[piece]?.length) {
      // Pièce numérotée : numéro (« EV 7 ») pris dans « Matériel canyon » ou « Matériel escalade ».
      const numero = texteDe(form, piece, 20);
      const dejaNote = personne.confie[piece] ?? "";
      if (numero && numero !== dejaNote) {
        if (!numeros[piece].includes(numero)) {
          return fail(400, { confie: { email, erreur: `Numéro « ${numero} » inconnu.` } });
        }
        // Une pièce déjà confiée à un autre participant (et pas rendue) ne peut pas être donnée deux fois.
        const autre = inscrits.find(
          (q) => q.email !== personne.email && q.confie[piece] === numero && !q.rendu[piece],
        );
        if (autre) {
          return fail(400, {
            confie: {
              email,
              erreur: `${numero} est déjà confié à ${`${autre.prenom} ${autre.nom.charAt(0)}.`.trim()}`,
            },
          });
        }
      }
      confie[piece] = numero;
    } else {
      // Coché : on garde une valeur déjà notée (ex. « Casque n°3 »), sinon « Oui ».
      confie[piece] = valeur === "oui" ? personne.confie[piece] || CONFIE : "";
    }
  }
  try {
    await confierMateriel(email, sortie, confie, rendu);
    return { confie: { email, ok: true as const } };
  } catch (e) {
    console.error("Matériel confié : enregistrement impossible", e);
    return fail(500, {
      confie: { email, erreur: "L’enregistrement a échoué. Réessayez dans un instant." },
    });
  }
}
