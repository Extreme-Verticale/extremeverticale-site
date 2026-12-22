import { fail, redirect } from "@sveltejs/kit";
import { chargerEvenement, chargerEvenementEncadrant, chargerEvenementsEncadrant } from "#lib/server/donnees.ts";
import { courrielConfigure, envoyerDemandeRetour } from "#lib/server/courriel.ts";
import {
  exigerEncadrant,
  texteDe,
  typesAutorises,
} from "#lib/server/encadrant.ts";
import { participants, piecesDe, typeDeSortie } from "#lib/server/inscriptions.ts";
import { listerMembres } from "#lib/server/membres.ts";
import {
  assignerMateriel,
  cordesDehors,
  dateFr,
  demanderRetour,
  enregistrerSortie,
  etatMateriel,
  mouvementsMateriel,
  etatSortie,
  inventaire,
} from "#lib/server/materiel.ts";
import type { Actions, PageServerLoad } from "./$types";

/** Personnes inscrites à un événement, quelle que soit sa date : les seules à qui assigner du matériel. */
async function inscritsDe(cle: string): Promise<{ email: string; nom: string }[]> {
  const evenement = await chargerEvenement(cle);
  if (!evenement) return [];
  return (await participants(evenement)).map((p) => ({
    email: p.email.toLowerCase(),
    nom: `${p.prenom} ${p.nom}`.trim(),
  }));
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const membre = exigerEncadrant(locals.membre);
  // Un encadrant canyon ne voit que « Canyon », un encadrant escalade que « Escalade ».
  const autorises = typesAutorises(membre);
  let evenements: Awaited<
    ReturnType<typeof chargerEvenementsEncadrant>
  > | null = null;
  try {
    evenements = await chargerEvenementsEncadrant();
  } catch (e) {
    console.error("Espace encadrant : lecture des événements impossible", e);
  }

  // « Gérer les sorties matériel » : l'événement choisi dans la liste (paramètre ?evenement=S-001).
  const cle = url.searchParams.get("evenement") ?? "";
  // Un événement plus ancien que la liste (sortie de matériel encore en cours) est lu à part.
  let trouve = evenements?.find((s) => s.cle === cle) ?? null;
  if (!trouve && cle) {
    try {
      trouve = await chargerEvenementEncadrant(cle);
    } catch (e) {
      console.error("Espace encadrant : lecture de l’événement impossible", e);
    }
  }
  // Choix « Canyon » / « Escalade » en haut de page (?type=canyon|escalade) ; sinon, celui de l'événement choisi.
  const demande = url.searchParams.get("type");
  const voulu =
    demande === "canyon" || demande === "escalade"
      ? demande
      : trouve
        ? typeDeSortie(trouve.activite)
        : null;
  const typeChoisi: "canyon" | "escalade" | null =
    voulu && autorises.includes(voulu)
      ? voulu
      : autorises.length === 1
        ? autorises[0]
        : null;
  // La liste ne propose que les événements du type choisi.
  const evenementsDuType =
    evenements && typeChoisi
      ? evenements.filter((s) => typeDeSortie(s.activite) === typeChoisi)
      : evenements;
  const choisi =
    trouve && (!typeChoisi || typeDeSortie(trouve.activite) === typeChoisi)
      ? trouve
      : null;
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
  const encadrants = Object.fromEntries((evenements ?? []).map((e) => [e.cle, e.encadrant]));
  // Tout l'inventaire de l'activité à cocher pour la sortie, et un résumé de ce que les inscrits ont demandé.
  type Cocher = {
    inventaire: Awaited<ReturnType<typeof inventaire>>;
    coches: string[];
    quantites: Record<string, number>;
    ailleurs: Record<string, string>;
    assignes: Record<string, string>;
  };
  let cocher: (Cocher & { demandes: { libelle: string; nombre: number; detail: string }[] }) | null = null;
  if (typeChoisi && choisi) {
    try {
      const [inv, etat] = await Promise.all([inventaire(typeChoisi), etatSortie(choisi.cle, typeChoisi, encadrants)]);
      const demandes = piecesDe(typeChoisi)
        .filter(({ piece }) => piece !== "tailleCombi")
        .map(({ piece, libelle }) => {
          const qui = (liste ?? []).filter((p) => p.demande[piece]);
          const tailles =
            piece === "combinaison"
              ? qui.map((p) => p.demande.tailleCombi).filter(Boolean).sort().join(", ")
              : "";
          return { libelle, nombre: qui.length, detail: tailles };
        })
        .filter((d) => d.nombre);
      cocher = { inventaire: inv, ...etat, demandes };
    } catch (e) {
      console.error("Matériel : lecture de l'inventaire impossible", e);
    }
  }
  // Vue : « État du matériel » par défaut ; « sortir » : cocher ce qui sort, décocher ce qui rentre ; « assigner ».
  const vueDemandee = url.searchParams.get("vue");
  const vue: "etat" | "sortir" | "assigner" =
    vueDemandee === "sortir" || vueDemandee === "assigner"
      ? vueDemandee
      : url.searchParams.has("evenement")
        ? "sortir"
        : "etat";
  let etat: Awaited<ReturnType<typeof etatMateriel>> | null = null;
  if (typeChoisi && vue !== "sortir") {
    try {
      etat = await etatMateriel(typeChoisi, encadrants);
    } catch (e) {
      console.error("Matériel : lecture de l'état impossible", e);
    }
  }
  // Mouvements de chaque pièce, sous l'inventaire (null : journal illisible pour l'instant).
  let mouvements: Awaited<ReturnType<typeof mouvementsMateriel>> | null = null;
  if (typeChoisi && vue === "etat") {
    try {
      mouvements = await mouvementsMateriel(typeChoisi);
    } catch (e) {
      console.error("Matériel : lecture du journal impossible", e);
    }
  }
  // Assigner : la sortie choisie, ses inscrits (null : lecture impossible) et la personne choisie (?pour=e-mail).
  const aAssigner =
    vue === "assigner" ? (etat?.ouvertes.find((o) => o.cle === url.searchParams.get("sortie")) ?? null) : null;
  let personnes: { email: string; nom: string }[] | null = [];
  if (aAssigner) {
    try {
      personnes = await inscritsDe(aAssigner.cle);
    } catch (e) {
      console.error("Matériel : lecture des inscrits impossible", e);
      personnes = null;
    }
  }
  const pour = url.searchParams.get("pour")?.toLowerCase() ?? "";
  const personne = personnes?.find((p) => p.email === pour) ?? null;
  return {
    aAssigner,
    personnes,
    personne,
    vue,
    etat,
    mouvements,
    cordes: etat && vue === "etat" ? cordesDehors(etat.ouvertes, mouvements) : [],
    evenements: evenementsDuType,
    cocher,
    typeChoisi,
    autorises,
    choisi,
  };
};

export const actions: Actions = {
  // Canyon : liste du matériel emporté pour toute la sortie (onglet « Matériel sorti »).
  sortir: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const cle = texteDe(form, "cle", 40);
    const ids = form.getAll("piece").map((v) => String(v).slice(0, 80)).slice(0, 400);
    // Matériel sans numéro : champs « qte:<nom> » (nombre de 1 à 99).
    const quantites: Record<string, number> = {};
    for (const [k, v] of form) {
      if (!k.startsWith("qte:")) continue;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 99) return fail(400, { sortie: { erreur: "Nombre non valide." } });
      if (n) quantites[k.slice(4, 84)] = n;
    }
    // Tailles de corde corrigées : « Corde→Corde 60 m ».
    const tailles = form.getAll("taille").slice(0, 99).flatMap((v): [string, string][] => {
      const [de, vers] = String(v).slice(0, 200).split("→");
      return de && vers ? [[de, vers]] : [];
    });
    const sortie = await chargerEvenementEncadrant(cle);
    const activite = sortie ? typeDeSortie(sortie.activite) : null;
    if (!sortie || !activite) return fail(404, { sortie: { erreur: "Événement introuvable." } });
    const cible = { cle: sortie.cle, date: dateFr(sortie.date), evenement: sortie.nom || sortie.lieu, activite };
    // Un encadrant canyon ne sort que du matériel canyon, un encadrant escalade que du matériel escalade.
    if (!typesAutorises(membre).includes(cible.activite)) {
      return fail(403, { sortie: { erreur: `Seuls les encadrants ${cible.activite} peuvent sortir ce matériel.` } });
    }
    try {
      const erreur = await enregistrerSortie(cible, ids, quantites, membre, tailles);
      if (erreur) return fail(400, { sortie: { erreur } });
    } catch (e) {
      console.error("Matériel sorti : enregistrement impossible", e);
      return fail(500, { sortie: { erreur: "L’enregistrement a échoué. Réessayez dans un instant." } });
    }
    // On reste sur la page, qui affiche « Le matériel est enregistré ».
    return { sortie: { ok: true as const } };
  },

  // Assigner du matériel à une personne (colonne « Assigné » de « Matériel sorti »).
  assigner: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const activite = form.get("activite");
    if (activite !== "canyon" && activite !== "escalade") return fail(400, { sortie: { erreur: "Activité inconnue." } });
    if (!typesAutorises(membre).includes(activite)) {
      return fail(403, { sortie: { erreur: `Seuls les encadrants ${activite} peuvent assigner ce matériel.` } });
    }
    const cle = texteDe(form, "cle", 40);
    const email = texteDe(form, "pour", 120).toLowerCase();
    // Le matériel ne s'assigne qu'à une personne inscrite à l'événement.
    let personne: { email: string; nom: string } | undefined;
    try {
      personne = (await inscritsDe(cle)).find((p) => p.email === email);
    } catch (e) {
      console.error("Matériel : lecture des inscrits impossible", e);
      return fail(500, { sortie: { erreur: "Les inscriptions sont momentanément indisponibles. Réessayez dans un instant." } });
    }
    if (!personne) return fail(400, { sortie: { erreur: "Cette personne n’est pas inscrite à cet événement." } });
    const ids = form.getAll("piece").map((v) => String(v).slice(0, 80)).slice(0, 400);
    const quantites: Record<string, number> = {};
    for (const [k, v] of form) {
      if (!k.startsWith("qte:")) continue;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 99) return fail(400, { sortie: { erreur: "Nombre non valide." } });
      if (n) quantites[k.slice(4, 84)] = n;
    }
    try {
      const erreur = await assignerMateriel(cle, activite, { email, nom: personne.nom }, ids, quantites, membre);
      if (erreur) return fail(400, { sortie: { erreur } });
    } catch (e) {
      console.error("Matériel : assignation impossible", e);
      return fail(500, { sortie: { erreur: "L’enregistrement a échoué. Réessayez dans un instant." } });
    }
    // Bien enregistré : même page, sans personne choisie, pour passer à la suivante.
    redirect(303, `?type=${activite}&vue=assigner&sortie=${encodeURIComponent(cle)}&assigne=1`);
  },

  // Demander par e-mail à une personne de rendre ce qu'elle a encore d'une sortie.
  relancer: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const email = texteDe(form, "pour", 120).toLowerCase();
    const refus = (statut: number, erreur: string) => fail(statut, { relance: { email, erreur } });
    const activite = form.get("activite");
    if (activite !== "canyon" && activite !== "escalade") return refus(400, "Activité inconnue.");
    if (!typesAutorises(membre).includes(activite)) {
      return refus(403, `Seuls les encadrants ${activite} peuvent demander ce matériel.`);
    }
    if (!courrielConfigure()) return refus(503, "L’envoi d’e-mails n’est pas configuré ici.");
    let copie: { nom: string; email: string } | null = null;
    try {
      const membres = await listerMembres();
      const personne = membres.find((m) => m.email.toLowerCase() === email);
      if (!personne) return refus(400, "Personne introuvable.");
      const erreur = await demanderRetour(
        texteDe(form, "cle", 40),
        activite,
        { email, nom: personne.nom },
        membre,
        async ({ assignePar, ...d }) => {
          // En copie : qui a assigné le matériel (sauf si c'est la personne elle-même, ou un nom porté par deux membres).
          const trouves = membres.filter((m) => m.nom.toLowerCase() === assignePar.toLowerCase());
          copie = trouves.length === 1 && trouves[0].email.toLowerCase() !== email ? trouves[0] : null;
          await envoyerDemandeRetour({
            ...d,
            email,
            nom: personne.nom,
            encadrant: `${membre.prenom} ${membre.nom}`.trim(),
            copie,
          });
        },
      );
      if (erreur) return refus(400, erreur);
    } catch (e) {
      console.error("Matériel : demande de retour impossible", e);
      return refus(500, "L’e-mail n’a pas pu être envoyé. Réessayez dans un instant.");
    }
    return { relance: { email, ok: true as const, copie: (copie as { nom: string } | null)?.nom ?? "" } };
  },
};
