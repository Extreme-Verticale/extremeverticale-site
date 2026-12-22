import { error, fail } from "@sveltejs/kit";
import {
  ACTIVITES,
  archiverEvenement,
  chargerEvenement,
  modifierEvenement,
} from "#lib/server/donnees.ts";
import {
  exigerEncadrant,
  lireFormulaireEvenement,
  typesAutorises,
} from "#lib/server/encadrant.ts";
import { participants, typeDeSortie } from "#lib/server/inscriptions.ts";
import { listerEncadrants } from "#lib/server/membres.ts";
import type { Actions, PageServerLoad } from "./$types";

// Page « Gérer » d'un événement (espace encadrant) : ses détails modifiables, ses participants
// et son archivage. L'événement est retrouvé par sa clé (S-001…).
export const load: PageServerLoad = async ({ locals, params }) => {
  const membre = exigerEncadrant(locals.membre);
  const evenement = await chargerEvenement(params.cle);
  if (!evenement) error(404, "Événement introuvable");
  let liste: Awaited<ReturnType<typeof participants>> | null = null;
  try {
    liste = await participants(evenement);
  } catch (e) {
    console.error("Gérer un événement : lecture des inscriptions impossible", e);
  }
  const type = typeDeSortie(evenement.activite);
  // Le matériel ne se gère que par un encadrant de la même activité (canyon ou escalade).
  const autorise = !!type && typesAutorises(membre).includes(type);
  return {
    evenement,
    participants: liste,
    materielReserve: type && !autorise ? type : null,
    // Le matériel se gère pour toute la sortie, sur « Gérer les sorties matériel ».
    typeMateriel: autorise ? type : null,
    activites: [...ACTIVITES],
    encadrants: await listerEncadrants().catch(() => [] as string[]),
  };
};

export const actions: Actions = {
  // Modifier les détails de l'événement dans l'onglet « Evenements » (sa clé ne change pas).
  modifier: async ({ locals, params, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const evenement = await chargerEvenement(params.cle);
    if (!evenement) return fail(404, { modification: { erreur: "Événement introuvable." } });
    const { valeurs, erreur } = lireFormulaireEvenement(
      await request.formData(),
      membre,
      evenement.activite,
    );
    if (erreur) return fail(400, { modification: { erreur, valeurs } });
    try {
      await modifierEvenement(params.cle, valeurs);
      return { modification: { ok: true } };
    } catch (e) {
      console.error("Modification d’événement impossible", e);
      return fail(500, {
        modification: {
          erreur: "Les modifications n’ont pas pu être enregistrées. Réessayez dans un instant.",
          valeurs,
        },
      });
    }
  },

  // Archiver (colonne « Archivé » = « oui ») ou désarchiver l'événement.
  archiver: async ({ locals, params, request }) => {
    exigerEncadrant(locals.membre);
    const archive = (await request.formData()).get("archive") === "oui";
    if (!(await chargerEvenement(params.cle)))
      return fail(404, { archivage: { erreur: "Événement introuvable." } });
    try {
      await archiverEvenement(params.cle, archive);
      return { archivage: { ok: true, archive } };
    } catch (e) {
      console.error("Archivage d’événement impossible", e);
      return fail(500, { archivage: { erreur: "L’archivage a échoué. Réessayez dans un instant." } });
    }
  },
};
