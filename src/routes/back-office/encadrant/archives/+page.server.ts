import { chargerEvenementsArchives } from "#lib/server/donnees.ts";
import { exigerEncadrant } from "#lib/server/encadrant.ts";
import { nombresInscrits, participantsParSortie } from "#lib/server/inscriptions.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  exigerEncadrant(locals.membre);
  try {
    const [evenements, inscrits, participants] = await Promise.all([
      chargerEvenementsArchives(),
      nombresInscrits(),
      participantsParSortie({ frais: true }),
    ]);
    return {
      evenements: evenements.map((e) => ({
        ...e,
        inscrits: inscrits[e.cle] ?? 0,
        participants: participants[e.cle] ?? [],
      })),
    };
  } catch (e) {
    console.error("Événements archivés : lecture impossible", e);
    return { evenements: null };
  }
};
