import { fail, redirect } from "@sveltejs/kit";
import { chargerEvenementEncadrant, chargerEvenementsEncadrant } from "#lib/server/donnees.ts";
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
  dateFr,
  demanderRetour,
  enregistrerSortie,
  estSortieLibre,
  etatMateriel,
  etatSortie,
  rentrerMateriel,
  inventaire,
  nouvelleCleLibre,
  sortiesLibres,
} from "#lib/server/materiel.ts";
import type { Actions, PageServerLoad } from "./$types";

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
  // Tout l'inventaire de l'activité à cocher pour la sortie, et un résumé de ce que les inscrits ont demandé.
  type Cocher = {
    inventaire: Awaited<ReturnType<typeof inventaire>>;
    coches: string[];
    quantites: Record<string, number>;
    ailleurs: Record<string, string>;
  };
  let cocher: (Cocher & { demandes: { libelle: string; nombre: number; detail: string }[] }) | null = null;
  if (typeChoisi && choisi) {
    try {
      const [inv, etat] = await Promise.all([inventaire(typeChoisi), etatSortie(choisi.cle, typeChoisi)]);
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
  // « Sans événement » (?mode=libre) : sorties de matériel hors événement (clés M-001…).
  const libre = !!typeChoisi && url.searchParams.get("mode") === "libre";
  let libres: Awaited<ReturnType<typeof sortiesLibres>> | null = null;
  let libreChoisie: { cle: string; date: string; motif: string } | null = null;
  let cocherLibre: Cocher | null = null;
  if (libre && typeChoisi) {
    try {
      libres = await sortiesLibres(typeChoisi);
      const cleLibre = url.searchParams.get("sortie") ?? "";
      const l = libres.find((x) => x.cle === cleLibre);
      libreChoisie = l
        ? { cle: l.cle, date: l.date.split("/").reverse().join("-"), motif: l.motif }
        : cleLibre === "nouvelle"
          ? { cle: "", date: new Date().toLocaleDateString("sv-SE", { timeZone: "Indian/Reunion" }), motif: "" }
          : null;
      if (libreChoisie) {
        const [inv, etat] = await Promise.all([
          inventaire(typeChoisi),
          etatSortie(libreChoisie.cle || "—", typeChoisi),
        ]);
        cocherLibre = { inventaire: inv, ...etat };
      }
    } catch (e) {
      console.error("Matériel sorti : lecture impossible", e);
    }
  }
  // Vue : « État du matériel » par défaut, « Sortir du matériel » ou « Rentrer du matériel ».
  const vueDemandee = url.searchParams.get("vue");
  const vue: "etat" | "sortir" | "rentrer" | "assigner" =
    vueDemandee === "sortir" || vueDemandee === "rentrer" || vueDemandee === "assigner"
      ? vueDemandee
      : url.searchParams.has("evenement") || url.searchParams.has("mode")
        ? "sortir"
        : "etat";
  let etat: Awaited<ReturnType<typeof etatMateriel>> | null = null;
  if (typeChoisi && vue !== "sortir") {
    try {
      etat = await etatMateriel(
        typeChoisi,
        Object.fromEntries((evenements ?? []).map((e) => [e.cle, e.encadrant])),
      );
    } catch (e) {
      console.error("Matériel : lecture de l'état impossible", e);
    }
  }
  // Rentrer : la sortie choisie (?sortie=S-004 ou M-001) et ce qui est encore dehors.
  const aRentrer =
    vue === "rentrer" ? (etat?.ouvertes.find((o) => o.cle === url.searchParams.get("sortie")) ?? null) : null;
  // Assigner : la sortie choisie, les personnes proposées (inscrits d'abord) et la personne choisie (?pour=e-mail).
  const aAssigner =
    vue === "assigner" ? (etat?.ouvertes.find((o) => o.cle === url.searchParams.get("sortie")) ?? null) : null;
  let personnes: { email: string; nom: string; inscrit: boolean }[] = [];
  if (aAssigner) {
    try {
      const evt = evenements?.find((e) => e.cle === aAssigner.cle) ?? null;
      const inscrits = evt ? await participants(evt) : [];
      const emails = new Set(inscrits.map((p) => p.email.toLowerCase()));
      personnes = [
        ...inscrits.map((p) => ({ email: p.email.toLowerCase(), nom: `${p.prenom} ${p.nom}`.trim(), inscrit: true })),
        ...(await listerMembres())
          .filter((m) => !emails.has(m.email.toLowerCase()))
          .map((m) => ({ email: m.email.toLowerCase(), nom: m.nom, inscrit: false })),
      ];
    } catch (e) {
      console.error("Matériel : lecture des personnes impossible", e);
    }
  }
  const pour = url.searchParams.get("pour")?.toLowerCase() ?? "";
  const personne = personnes.find((p) => p.email === pour) ?? null;
  return {
    aAssigner,
    personnes,
    personne,
    vue,
    etat,
    aRentrer,
    libre,
    libres,
    libreChoisie,
    cocherLibre,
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
    const nbPieces = ids.length + Object.values(quantites).reduce((a, n) => a + n, 0);
    // Sans événement : nouvelle sortie (clé vide) ou sortie M-NNN existante, avec activité, date et motif.
    const sansEvenement = form.get("libre") === "1";
    let cible: { cle: string; date: string; evenement: string; activite: "canyon" | "escalade" };
    if (sansEvenement) {
      const activite = form.get("activite");
      if (activite !== "canyon" && activite !== "escalade") return fail(400, { sortie: { erreur: "Activité inconnue." } });
      const date = texteDe(form, "date", 10);
      const motif = texteDe(form, "motif", 120);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, { sortie: { erreur: "Indiquez la date." } });
      if (!motif) return fail(400, { sortie: { erreur: "Indiquez le nom de la sortie." } });
      if (cle && !estSortieLibre(cle)) return fail(400, { sortie: { erreur: "Sortie introuvable." } });
      cible = { cle, date: dateFr(date), evenement: motif, activite };
    } else {
      const sortie = await chargerEvenementEncadrant(cle);
      const activite = sortie ? typeDeSortie(sortie.activite) : null;
      if (!sortie || !activite) return fail(404, { sortie: { erreur: "Événement introuvable." } });
      cible = { cle: sortie.cle, date: dateFr(sortie.date), evenement: sortie.nom || sortie.lieu, activite };
    }
    // Un encadrant canyon ne sort que du matériel canyon, un encadrant escalade que du matériel escalade.
    if (!typesAutorises(membre).includes(cible.activite)) {
      return fail(403, { sortie: { erreur: `Seuls les encadrants ${cible.activite} peuvent sortir ce matériel.` } });
    }
    try {
      if (sansEvenement && !cible.cle) {
        if (!nbPieces) return fail(400, { sortie: { erreur: "Cochez au moins une pièce." } });
        cible.cle = await nouvelleCleLibre();
      }
      const erreur = await enregistrerSortie(cible, ids, quantites, membre);
      if (erreur) return fail(400, { sortie: { erreur } });
    } catch (e) {
      console.error("Matériel sorti : enregistrement impossible", e);
      return fail(500, { sortie: { erreur: "L’enregistrement a échoué. Réessayez dans un instant." } });
    }
    // Bien enregistré : retour sur « Mon espace encadrant », qui l'affiche.
    redirect(303, "/back-office/encadrant?materiel=sorti");
  },

  // Rentrer du matériel : ce qui est revenu d'une sortie (colonne « Rentré » de « Matériel sorti »).
  rentrer: async ({ locals, request }) => {
    const membre = exigerEncadrant(locals.membre);
    const form = await request.formData();
    const activite = form.get("activite");
    if (activite !== "canyon" && activite !== "escalade") return fail(400, { sortie: { erreur: "Activité inconnue." } });
    if (!typesAutorises(membre).includes(activite)) {
      return fail(403, { sortie: { erreur: `Seuls les encadrants ${activite} peuvent rentrer ce matériel.` } });
    }
    const cle = texteDe(form, "cle", 40);
    const ids = form.getAll("piece").map((v) => String(v).slice(0, 80)).slice(0, 400);
    const quantites: Record<string, number> = {};
    for (const [k, v] of form) {
      if (!k.startsWith("qte:")) continue;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 99) return fail(400, { sortie: { erreur: "Nombre non valide." } });
      if (n) quantites[k.slice(4, 84)] = n;
    }
    try {
      const erreur = await rentrerMateriel(cle, activite, ids, quantites, membre);
      if (erreur) return fail(400, { sortie: { erreur } });
    } catch (e) {
      console.error("Matériel : retour impossible", e);
      return fail(500, { sortie: { erreur: "L’enregistrement a échoué. Réessayez dans un instant." } });
    }
    redirect(303, "/back-office/encadrant?materiel=rentre");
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
    const personne = (await listerMembres()).find((m) => m.email.toLowerCase() === email);
    if (!personne) return fail(400, { sortie: { erreur: "Personne introuvable." } });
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
    return { sortie: { ok: true as const } };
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
    try {
      const personne = (await listerMembres()).find((m) => m.email.toLowerCase() === email);
      if (!personne) return refus(400, "Personne introuvable.");
      const erreur = await demanderRetour(
        texteDe(form, "cle", 40),
        activite,
        { email, nom: personne.nom },
        membre,
        (d) =>
          envoyerDemandeRetour({
            ...d,
            email,
            nom: personne.nom,
            encadrant: `${membre.prenom} ${membre.nom}`.trim(),
          }),
      );
      if (erreur) return refus(400, erreur);
    } catch (e) {
      console.error("Matériel : demande de retour impossible", e);
      return refus(500, "L’e-mail n’a pas pu être envoyé. Réessayez dans un instant.");
    }
    return { relance: { email, ok: true as const } };
  },
};
