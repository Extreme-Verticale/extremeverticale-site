import { listerEncadrants } from "#lib/server/membres.ts";
import { fail } from "@sveltejs/kit";
import { ACTIVITES, creerEvenement } from "#lib/server/donnees.ts";
import { exigerEncadrant, lireFormulaireEvenement } from "#lib/server/encadrant.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  exigerEncadrant(locals.membre);
  return {
    activites: [...ACTIVITES],
    encadrants: await listerEncadrants().catch(() => [] as string[]),
  };
};

export const actions: Actions = {
  // Créer un événement dans l'onglet « Evenements ».
  creer: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const { valeurs, erreur } = lireFormulaireEvenement(form, membre);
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
