import { chargerTousEvenements } from "#lib/server/donnees.ts";
import { exigerEncadrant, typesAutorises } from "#lib/server/encadrant.ts";
import { nombresInscrits, participantsParSortie, typeDeSortie } from "#lib/server/inscriptions.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const autorises = typesAutorises(exigerEncadrant(locals.membre));
  try {
    const [evenements, inscrits, participants] = await Promise.all([
      chargerTousEvenements(),
      nombresInscrits(),
      participantsParSortie({ frais: true }),
    ]);
    return {
      evenements: evenements.map((e) => {
        // Bouton « Gérer le matériel » : seulement pour un encadrant de la même activité.
        const type = typeDeSortie(e.activite);
        return {
          ...e,
          inscrits: inscrits[e.cle] ?? 0,
          participants: participants[e.cle] ?? [],
          typeMateriel: type && autorises.includes(type) ? type : null,
        };
      }),
    };
  } catch (e) {
    console.error(
      "Espace encadrant : lecture des événements impossible",
      e,
    );
    return { evenements: null };
  }
};
