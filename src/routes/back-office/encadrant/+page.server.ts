import { chargerTousEvenements } from "#lib/server/donnees.ts";
import { exigerEncadrant } from "#lib/server/encadrant.ts";
import { nombresInscrits } from "#lib/server/inscriptions.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  exigerEncadrant(locals.membre);
  try {
    const [evenements, inscrits] = await Promise.all([
      chargerTousEvenements(),
      nombresInscrits(),
    ]);
    return {
      evenements: evenements.map((e) => ({
        ...e,
        inscrits: inscrits[e.cle] ?? 0,
      })),
    };
  } catch (e) {
    console.error(
      "Mon espace encadrant : lecture des événements impossible",
      e,
    );
    return { evenements: null };
  }
};
