import { fail } from "@sveltejs/kit";
import { ACTIVITES, creerEvenement } from "#lib/server/donnees.ts";
import { exigerEncadrant, texteDe } from "#lib/server/encadrant.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  exigerEncadrant(locals.membre);
  return { activites: [...ACTIVITES] };
};

/** « AAAA-MM-JJ » qui existe vraiment (pas de 31 février). */
function dateValide(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

export const actions: Actions = {
  // Créer un événement dans l'onglet « Evenements ».
  creer: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const valeurs = {
      date: texteDe(form, "date", 10),
      nom: texteDe(form, "nom", 100),
      activite: texteDe(form, "activite", 30),
      lieu: texteDe(form, "lieu", 100),
      niveau: texteDe(form, "niveau", 60),
      places: texteDe(form, "places", 3),
      encadrant:
        texteDe(form, "encadrant", 100) ||
        `${membre.prenom} ${membre.nom}`.trim(),
      commentaire: texteDe(form, "commentaire", 500),
      inscription: form.get("inscription") === "oui",
    };
    const erreur = !valeurs.nom
      ? "Indiquez le nom de l’événement."
      : !dateValide(valeurs.date)
        ? "Indiquez une date valide."
        : !(ACTIVITES as readonly string[]).includes(valeurs.activite)
          ? "Choisissez une activité."
          : valeurs.places && !/^\d{1,3}$/.test(valeurs.places)
            ? "Le nombre de places doit être un nombre entier."
            : null;
    if (erreur) return fail(400, { creation: { erreur, valeurs } });
    try {
      const cle = await creerEvenement(valeurs);
      return { creation: { ok: true, nom: valeurs.nom, cle } };
    } catch (e) {
      console.error("Création d’événement impossible", e);
      return fail(500, {
        creation: {
          erreur:
            "L’événement n’a pas pu être enregistré. Réessayez dans un instant.",
          valeurs,
        },
      });
    }
  },
};
