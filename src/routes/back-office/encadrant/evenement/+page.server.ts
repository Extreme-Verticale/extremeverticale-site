import { listerEncadrants } from "#lib/server/membres.ts";
import { fail, redirect } from "@sveltejs/kit";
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
    let cle = "";
    try {
      cle = await creerEvenement(valeurs);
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
    // Bien enregistré : retour sur « Mon espace encadrant », qui l'affiche.
    redirect(303, `/back-office/encadrant?cree=${encodeURIComponent(cle || "oui")}`);
  },
};
