import { chargerTousEvenements } from "#lib/server/donnees.ts";
import { exigerEncadrant, typesAutorises } from "#lib/server/encadrant.ts";
import { nombresInscrits } from "#lib/server/inscriptions.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const membre = exigerEncadrant(locals.membre);
  // Cartes « Gérer les sorties matériel » : une par activité que l'encadrant peut gérer.
  const types = membre ? typesAutorises(membre) : [];
  try {
    const [evenements, inscrits] = await Promise.all([
      chargerTousEvenements(),
      nombresInscrits(),
    ]);
    return {
      types,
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
    return { types, evenements: null };
  }
};
