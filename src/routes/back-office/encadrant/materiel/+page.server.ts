import { fail } from "@sveltejs/kit";
import { chargerEvenementsEncadrant } from "#lib/server/donnees.ts";
import { exigerEncadrant, texteDe } from "#lib/server/encadrant.ts";
import {
  CONFIE,
  confierMateriel,
  participants,
  piecesDe,
  typeDeSortie,
  type ChoixMateriel,
} from "#lib/server/inscriptions.ts";
import { CHOIX_TAILLE_COMBI } from "#lib/server/membres.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  exigerEncadrant(locals.membre);
  let evenements: Awaited<
    ReturnType<typeof chargerEvenementsEncadrant>
  > | null = null;
  try {
    evenements = await chargerEvenementsEncadrant();
  } catch (e) {
    console.error("Espace encadrant : lecture des événements impossible", e);
  }

  // « Sortir du matériel » : l'événement choisi dans la liste (paramètre ?evenement=S-001).
  const cle = url.searchParams.get("evenement") ?? "";
  const choisi = evenements?.find((s) => s.cle === cle) ?? null;
  let liste: Awaited<ReturnType<typeof participants>> | null = null;
  if (choisi) {
    try {
      liste = await participants(choisi);
    } catch (e) {
      console.error(
        "Espace encadrant : lecture des inscriptions impossible",
        e,
      );
    }
  }
  const type = choisi ? typeDeSortie(choisi.activite) : null;
  return {
    evenements,
    choisi,
    participants: liste,
    pieces: type ? piecesDe(type) : [],
    tailles: [...CHOIX_TAILLE_COMBI],
  };
};

export const actions: Actions = {
  // Noter le matériel confié à un participant (colonnes « Confié – … » de « Log Événements »).
  confier: async ({ locals, request }) => {
    exigerEncadrant(locals.membre);
    const form = await request.formData();
    const cle = texteDe(form, "cle", 40);
    const email = texteDe(form, "email", 200);
    const sortie = (await chargerEvenementsEncadrant()).find(
      (s) => s.cle === cle,
    );
    const type = sortie ? typeDeSortie(sortie.activite) : null;
    if (!sortie || !type)
      return fail(404, { confie: { email, erreur: "Événement introuvable." } });
    const personne = (await participants(sortie)).find(
      (p) => p.email === email.toLowerCase(),
    );
    if (!personne) {
      return fail(404, {
        confie: {
          email,
          erreur: "Cette personne n’est pas inscrite à l’événement.",
        },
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
        if (
          valeur &&
          !(CHOIX_TAILLE_COMBI as readonly string[]).includes(valeur)
        ) {
          return fail(400, { confie: { email, erreur: "Taille non valide." } });
        }
        confie[piece] = valeur;
      } else {
        // Coché : on garde une valeur déjà notée (ex. « Casque n°3 »), sinon « Oui ».
        confie[piece] =
          valeur === "oui" ? personne.confie[piece] || CONFIE : "";
      }
    }
    try {
      await confierMateriel(email, sortie, confie, rendu);
      return { confie: { email, ok: true } };
    } catch (e) {
      console.error("Matériel confié : enregistrement impossible", e);
      return fail(500, {
        confie: {
          email,
          erreur: "L’enregistrement a échoué. Réessayez dans un instant.",
        },
      });
    }
  },
};
