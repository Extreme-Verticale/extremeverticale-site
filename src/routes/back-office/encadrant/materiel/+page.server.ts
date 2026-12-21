import { fail } from "@sveltejs/kit";
import { chargerEvenementsEncadrant } from "#lib/server/donnees.ts";
import { enregistrerMateriel, exigerEncadrant, texteDe } from "#lib/server/encadrant.ts";
import { participants, piecesDe, typeDeSortie } from "#lib/server/inscriptions.ts";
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
  // Noter le matériel confié / rendu d'un participant (colonnes « Confié – … » et « Rendu – … »).
  confier: async ({ locals, request }) => {
    exigerEncadrant(locals.membre);
    const form = await request.formData();
    const cle = texteDe(form, "cle", 40);
    const sortie = (await chargerEvenementsEncadrant()).find((s) => s.cle === cle) ?? null;
    return enregistrerMateriel(form, sortie);
  },
};
