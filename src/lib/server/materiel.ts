import { avecNombre, cleCorde, estCorde, lireCorde } from '../cordes.ts';
import { abregerNoms } from '../noms.ts';
import type { Membre } from './membres.ts';
import { ajouterLigneNommee, lireFeuille, modifierCellules } from './sheets.ts';

/**
 * Matériel sorti pour toute une sortie (et non personne par personne) : l'encadrant coche dans
 * l'inventaire (« Matériel canyon » ou « Matériel escalade ») ce qu'il emporte. L'onglet « Matériel sorti »
 * garde une ligne par sortie : Clé · Date · Événement · Activité · Matériel (liste) · Nombre · Sorti par ·
 * Mis à jour le · Rentré (ce qui est déjà revenu) · Assigné (qui a quoi) · Rendu le (tout est revenu). La clé est celle de l'événement (« S-004 »).
 *
 * Pièce numérotée (« Casque EV 3 ») : une case à cocher, et elle ne peut pas partir avec deux sorties à la fois.
 * Matériel sans numéro (« Dégaines ») : un nombre, noté « Dégaines ×3 ».
 * Les casques numérotés sont les mêmes au canyon et à l'escalade : sorti dans une activité, un casque est
 * indisponible dans l'autre.
 */

export type Activite = 'canyon' | 'escalade';
export const NOM_ACTIVITE: Record<Activite, string> = { canyon: 'Canyon', escalade: 'Escalade' };

export type PieceInventaire = {
	id: string; // « Combinaison EV 7 », « Corde Push 9 », « Dégaines »
	categorie: string;
	etiquette: string; // ce qu'on lit sur la case : « EV 7 », « Push 9 · 100 m », « Dégaines »
	quantite?: true; // sans numéro : on indique un nombre
};
export type CategorieInventaire = { categorie: string; pieces: PieceInventaire[]; quantites?: true };

/** Pièces communes au canyon et à l'escalade (mêmes numéros dans les deux onglets d'inventaire). */
const estPartagee = (id: string) => /^casques?\s/i.test(id);

const SEPARATEUR = '; ';
export const GROUPE_SANS_NUMERO = 'Matériel sans numéro';

/** Inventaire d'une activité, rangé par catégorie dans l'ordre de l'onglet ; le matériel sans numéro à la fin. */
export async function inventaire(activite: Activite): Promise<CategorieInventaire[]> {
	const res: CategorieInventaire[] = [];
	const sansNumero: PieceInventaire[] = [];
	for (const l of await lireFeuille(activite === 'canyon' ? 'materielCanyon' : 'materielEscalade')) {
		const categorie = (l.categorie ?? '').trim();
		const numero = (l.numero ?? '').trim();
		const modele = (l.modele ?? '').trim();
		const longueur = (l.longueur_m ?? l.longueur ?? '').trim();
		const nomPiece = numero || modele;
		if (!categorie) continue;
		if (!nomPiece) {
			if (!sansNumero.some((p) => p.id === categorie)) {
				sansNumero.push({ id: categorie, categorie, etiquette: categorie, quantite: true });
			}
			continue;
		}
		let groupe = res.find((g) => g.categorie === categorie);
		if (!groupe) res.push((groupe = { categorie, pieces: [] }));
		groupe.pieces.push({
			id: `${categorie} ${nomPiece}`,
			categorie,
			etiquette: longueur ? `${nomPiece} · ${longueur} m` : nomPiece
		});
	}
	if (sansNumero.length) res.push({ categorie: GROUPE_SANS_NUMERO, pieces: sansNumero, quantites: true });
	return res;
}

/** « Dégaines ×3 » → ['Dégaines', 3] ; « Casque EV 1 » → ['Casque EV 1', 0]. */
function lireEntree(texte: string): [string, number] {
	const m = /^(.*?)\s*×\s*(\d+)$/.exec(texte);
	return m ? [m[1].trim(), Number(m[2])] : [texte, 0];
}

type LigneSortie = {
	cle: string;
	date: string;
	evenement: string;
	activite: Activite;
	pieces: string[];
	quantites: Record<string, number>;
	/** Ce qui est encore dehors (sorti moins rentré) ; vide si « Rendu le » est rempli. */
	dehors: string[];
	quantitesDehors: Record<string, number>;
	assignations: Assignation[];
	sortiPar: string;
	misAJour: string;
	rendu: string;
};

/** « Casque EV 3 → Marie Dupont <marie@exemple.fr> » ; « Dégaines ×2 → … » pour le matériel sans numéro. */
export type Assignation = { piece: string; nombre: number; nom: string; email: string };

function lireAssignations(texte: string): Assignation[] {
	const res: Assignation[] = [];
	for (const brut of (texte ?? '').split(';')) {
		const m = /^(.*?)\s*→\s*(.*?)\s*<([^>]+)>\s*$/.exec(brut.trim());
		if (!m) continue;
		const [piece, n] = lireEntree(m[1].trim());
		res.push({ piece, nombre: n, nom: m[2], email: m[3].trim().toLowerCase() });
	}
	return res;
}
const ecrireAssignations = (a: Assignation[]) =>
	a
		.map((x) => `${x.nombre ? `${x.piece} ×${x.nombre}` : x.piece} → ${x.nom.replace(/[<>;→]/g, '')} <${x.email}>`)
		.join(SEPARATEUR);

/** « Casque EV 1; Dégaines ×3 » → pièces numérotées et quantités. */
function lireListe(texte: string): { pieces: string[]; quantites: Record<string, number> } {
	const pieces: string[] = [];
	const quantites: Record<string, number> = {};
	for (const brut of (texte ?? '').split(';')) {
		const t = brut.trim();
		if (!t) continue;
		const [nom, n] = lireEntree(t);
		if (n) quantites[nom] = (quantites[nom] ?? 0) + n;
		else pieces.push(nom);
	}
	return { pieces, quantites };
}
const ecrireListe = (pieces: string[], quantites: Record<string, number>) =>
	[...pieces, ...Object.entries(quantites).filter(([, n]) => n > 0).map(([k, n]) => `${k} ×${n}`)].join(SEPARATEUR);

async function lignesSorties(frais = false): Promise<LigneSortie[]> {
	return (await lireFeuille('materielSorti', { frais }))
		.filter((l) => (l.cle ?? '').trim())
		.map((l) => {
			const { pieces, quantites } = lireListe(l.materiel ?? '');
			const rentre = lireListe(l.rentre ?? '');
			const rendu = (l.rendu_le ?? '').trim();
			const quantitesDehors: Record<string, number> = {};
			if (!rendu) {
				for (const [k, n] of Object.entries(quantites)) {
					const reste = n - (rentre.quantites[k] ?? 0);
					if (reste > 0) quantitesDehors[k] = reste;
				}
			}
			return {
				cle: l.cle.trim(),
				date: (l.date ?? '').trim(),
				evenement: (l.evenement ?? '').trim(),
				// Lignes d'avant la colonne « Activité » : canyon.
				activite: /escalade/i.test(l.activite ?? '') ? ('escalade' as const) : ('canyon' as const),
				pieces,
				quantites,
				dehors: rendu ? [] : pieces.filter((p) => !rentre.pieces.includes(p)),
				quantitesDehors,
				assignations: lireAssignations(l.assigne ?? ''),
				sortiPar: (l.sorti_par ?? '').trim(),
				misAJour: (l.mis_a_jour_le ?? '').trim(),
				rendu
			};
		});
}

/** Pièces d'une sortie encore dehors qui comptent pour l'inventaire de `activite` (les casques comptent pour les deux). */
const dehorsPour = (l: LigneSortie, activite: Activite) =>
	l.activite === activite ? l.dehors : l.dehors.filter(estPartagee);

/** Nom de la sortie, avec l'activité si ce n'est pas celle qu'on regarde : « Sortie bloc (escalade) ». */
const titrePour = (l: LigneSortie, activite: Activite) =>
	`${l.evenement || l.cle}${l.activite === activite ? '' : ` (${l.activite})`}`;

/** Prénom de l'encadrant de référence : premier encadrant de l'événement, sinon qui a sorti le matériel. */
const prenomReference = (l: LigneSortie, encadrants: Record<string, string>) =>
	((encadrants[l.cle] ?? '').split(',')[0].trim() || l.sortiPar).split(/\s+/)[0] ?? '';

/**
 * Ce qui est dehors avec cette sortie, et les pièces numérotées parties avec une autre sortie (pas encore
 * rendues) : même activité, plus les casques de l'autre activité.
 */
export async function etatSortie(
	cle: string,
	activite: Activite,
	/** Encadrant(s) de chaque événement, par clé. */
	encadrants: Record<string, string> = {}
): Promise<{
	coches: string[];
	quantites: Record<string, number>;
	/** Autre sortie où est la pièce, et son encadrant : « Canyon Bras Rouge · Vincent » (jamais à qui elle est assignée). */
	ailleurs: Record<string, string>;
	/** À qui est assignée chaque pièce encore dehors : « Marie D. » (« Marie D. ×2 » pour le matériel sans numéro ; cordes : un nom par corde). */
	assignes: Record<string, string>;
}> {
	const lignes = await lignesSorties(true);
	const ici = lignes.find((l) => l.cle === cle);
	const ailleurs: Record<string, string> = {};
	for (const l of lignes) {
		if (l.cle === cle) continue;
		const ou = [titrePour(l, activite), prenomReference(l, encadrants)].filter(Boolean).join(' · ');
		for (const p of dehorsPour(l, activite)) ailleurs[p] = ou;
	}
	const noms: Record<string, string[]> = {};
	for (const a of ici?.assignations ?? []) {
		const n = a.nombre ? Math.min(a.nombre, ici?.quantitesDehors[a.piece] ?? 0) : 0;
		if (a.nombre ? !n : !ici?.dehors.includes(a.piece)) continue;
		const nom = abregerNoms(a.nom);
		// Cordes : un nom par corde, pour l'afficher sur la ligne de chacune.
		(noms[a.piece] ??= []).push(...(estCorde(a.piece) && n ? Array<string>(n).fill(nom) : [`${nom}${n ? ` ×${n}` : ''}`]));
	}
	const assignes = Object.fromEntries(Object.entries(noms).map(([piece, qui]) => [piece, qui.join(', ')]));
	return { coches: ici?.dehors ?? [], quantites: ici?.quantitesDehors ?? {}, ailleurs, assignes };
}

/**
 * Journal : une ligne par action dans l'onglet « Journal matériel »
 * (Date · Heure · Action · Par · Clé · Événement · Activité · Détail). Une erreur ici n'annule pas l'action.
 */
async function journaliser(
	action: 'Sortie' | 'Retour' | 'Taille de corde' | 'Assignation' | 'Demande de retour',
	cible: { cle: string; evenement: string; activite: Activite },
	membre: Membre,
	detail: string
): Promise<void> {
	const d = new Date();
	const tz = { timeZone: 'Indian/Reunion' } as const;
	try {
		await ajouterLigneNommee('journalMateriel', {
			date: new Intl.DateTimeFormat('fr-FR', { ...tz, dateStyle: 'short' }).format(d),
			heure: new Intl.DateTimeFormat('fr-FR', { ...tz, hour: '2-digit', minute: '2-digit' }).format(d),
			action,
			par: `${membre.prenom} ${membre.nom}`.trim(),
			cle: cible.cle,
			evenement: cible.evenement,
			activite: NOM_ACTIVITE[cible.activite],
			detail: detail.slice(0, 20000)
		});
	} catch (e) {
		console.error('Journal matériel : écriture impossible', e);
	}
}

const maintenant = () =>
	new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Indian/Reunion' }).format(
		new Date()
	);

/** Identifie une sortie de matériel : l'événement auquel elle est liée (« S-004 »). */
export type CibleSortie = { cle: string; date: string; evenement: string; activite: Activite };

/**
 * Change la taille de cordes déjà dehors : la même corde garde sa place (et la personne à qui elle est assignée).
 * Modifie `ligne` ; renvoie ce qui a changé, pour le journal.
 */
function corrigerTailles(ligne: LigneSortie, tailles: [string, string][]): string[] {
	const faites: string[] = [];
	const deplacer = (q: Record<string, number>, de: string, vers: string) => {
		q[de] -= 1;
		if (!q[de]) delete q[de];
		q[vers] = (q[vers] ?? 0) + 1;
	};
	for (const [de, vers] of tailles) {
		const a = lireCorde(de);
		const b = lireCorde(vers);
		if (!estCorde(de) || de === vers || a.base !== b.base || vers !== cleCorde(b.base, b.taille)) continue;
		if (!ligne.quantitesDehors[de]) continue;
		deplacer(ligne.quantites, de, vers);
		deplacer(ligne.quantitesDehors, de, vers);
		// Plus assez de cordes de l'ancienne taille pour ceux qui en ont : l'assignation suit la corde.
		const assignees = ligne.assignations.filter((x) => x.nombre && x.piece === de);
		if (assignees.reduce((t, x) => t + x.nombre, 0) > (ligne.quantitesDehors[de] ?? 0)) {
			const qui = assignees[assignees.length - 1];
			qui.nombre -= 1;
			if (!qui.nombre) ligne.assignations = ligne.assignations.filter((x) => x !== qui);
			const deja = ligne.assignations.find((x) => x.nombre && x.piece === vers && x.email === qui.email);
			if (deja) deja.nombre += 1;
			else ligne.assignations.push({ ...qui, piece: vers, nombre: 1 });
		}
		faites.push(`${de} → ${vers}`);
	}
	return faites;
}

/**
 * Enregistre ce qui est dehors avec la sortie : une pièce cochée sort, une pièce qui était dehors et qui
 * n'est plus cochée est rentrée (colonne « Rentré » ; quand tout est revenu, « Rendu le » est rempli).
 * `ids` : pièces numérotées cochées ; `quantites` : nombre de chaque matériel sans numéro.
 * `tailles` : tailles de corde corrigées ([« Corde », « Corde 60 m »]) : la même corde, ni sortie ni rentrée.
 * Renvoie une erreur lisible ou null.
 */
export async function enregistrerSortie(
	cible: CibleSortie,
	ids: string[],
	quantites: Record<string, number>,
	membre: Membre,
	tailles: [string, string][] = []
): Promise<string | null> {
	const inv = await inventaire(cible.activite);
	const pieces = inv.flatMap((g) => g.pieces);
	const numerotees = pieces.filter((p) => !p.quantite).map((p) => p.id);
	const aCompter = new Set(pieces.filter((p) => p.quantite).map((p) => p.id));
	const choisis = [...new Set(ids)];
	if (choisis.some((id) => !numerotees.includes(id)) || Object.keys(quantites).some((id) => !aCompter.has(lireCorde(id).base))) {
		return 'Une pièce cochée n’existe plus dans l’inventaire. Rechargez la page.';
	}
	const { ailleurs, coches } = await etatSortie(cible.cle, cible.activite);
	// Une pièce déjà dehors avec cette sortie peut y rester (double sortie d'avant, à régler en la décochant).
	const pris = choisis.filter((id) => ailleurs[id] && !coches.includes(id));
	if (pris.length) {
		return `Déjà sorti pour une autre sortie : ${pris.map((id) => `${id} (${ailleurs[id]})`).join(', ')}.`;
	}
	// Ordre de l'inventaire, pour une liste lisible dans le Google Sheets.
	const parOrdre = (a: string, b: string) => numerotees.indexOf(a) - numerotees.indexOf(b);
	choisis.sort(parOrdre);
	const total = choisis.length + Object.values(quantites).reduce((a, n) => a + n, 0);
	const avant = (await lignesSorties(true)).find((l) => l.cle === cible.cle);
	if (!avant && !total) return 'Cochez au moins une pièce.';
	const corrigees = avant ? corrigerTailles(avant, tailles) : [];
	// Mouvements de cet enregistrement : ce qui sort et ce qui rentre.
	const sorties = choisis.filter((p) => !avant?.dehors.includes(p));
	const retours = (avant?.dehors ?? []).filter((p) => !choisis.includes(p));
	const sortiesQ: Record<string, number> = {};
	const retoursQ: Record<string, number> = {};
	for (const k of new Set([...Object.keys(quantites), ...Object.keys(avant?.quantitesDehors ?? {})])) {
		const ecart = (quantites[k] ?? 0) - (avant?.quantitesDehors[k] ?? 0);
		if (ecart > 0) sortiesQ[k] = ecart;
		if (ecart < 0) retoursQ[k] = -ecart;
	}
	const ilSort = sorties.length > 0 || Object.keys(sortiesQ).length > 0;
	const ilRentre = retours.length > 0 || Object.keys(retoursQ).length > 0;
	// Rentré (avant ou maintenant) : reste noté, mais une pièce qu'on ressort n'est plus « rentrée ».
	const rentrees = (avant?.pieces ?? []).filter((p) => !choisis.includes(p));
	const rentreQ: Record<string, number> = { ...retoursQ };
	for (const [k, n] of Object.entries(avant?.quantites ?? {})) {
		const r = n - (avant?.quantitesDehors[k] ?? 0);
		if (r > 0) rentreQ[k] = (rentreQ[k] ?? 0) + r;
	}
	const toutQ = { ...rentreQ };
	for (const [k, n] of Object.entries(quantites)) toutQ[k] = (toutQ[k] ?? 0) + n;
	const toutes = [...choisis, ...rentrees].sort(parOrdre);
	const valeurs = {
		date: cible.date,
		evenement: cible.evenement,
		activite: NOM_ACTIVITE[cible.activite],
		materiel: ecrireListe(toutes, toutQ),
		nombre: String(toutes.length + Object.values(toutQ).reduce((a, n) => a + n, 0)),
		// Un simple retour ne change pas qui a sorti le matériel.
		sorti_par: avant && !ilSort ? avant.sortiPar : `${membre.prenom} ${membre.nom}`.trim(),
		mis_a_jour_le: maintenant()
	};
	if (avant) {
		await modifierCellules('materielSorti', (l) => (l.cle ?? '').trim() === cible.cle, {
			...valeurs,
			rentre: ecrireListe(rentrees, rentreQ),
			// Une pièce rentrée ou ressortie n'est plus assignée à la personne d'avant.
			assigne: ecrireAssignations(
				avant.assignations.filter((a) =>
					a.nombre
						? (avant.quantitesDehors[a.piece] ?? 0) > 0 && (quantites[a.piece] ?? 0) > 0
						: avant.dehors.includes(a.piece) && choisis.includes(a.piece)
				)
			),
			rendu_le: total ? '' : avant.rendu || maintenant()
		});
	} else await ajouterLigneNommee('materielSorti', { cle: cible.cle, ...valeurs });
	if (corrigees.length) await journaliser('Taille de corde', cible, membre, corrigees.join(SEPARATEUR));
	if (ilSort) await journaliser('Sortie', cible, membre, ecrireListe(sorties, sortiesQ));
	if (ilRentre) {
		await journaliser('Retour', cible, membre, `${ecrireListe(retours, retoursQ)}${total ? '' : ' — tout est rentré'}`);
	}
	return null;
}

/** Un mouvement d'une pièce : sortie ou retour, quand, avec quelle sortie et par qui. */
export type Mouvement = {
	/** Pièce de l'inventaire (« Casque EV 3 », « Corde » quelle que soit la taille). */
	piece: string;
	materiel: string; // « Casque EV 3 », « Corde 60 m », « Dégaines ×2 »
	sens: 'Sortie' | 'Retour';
	date: string;
	heure: string;
	sortie: string;
	par: string;
	cle: string; // clé de la sortie (« S-004 »)
	/** Pièce encore dehors depuis ce mouvement. */
	dehors: boolean;
	/** Dehors : à qui elle est assignée ; `aRendre` : tout ce que la personne a encore de cette sortie. */
	assignes: { nom: string; email: string; aRendre: string[]; relance: boolean }[];
};

/**
 * Tous les mouvements d'une activité, pièce par pièce, les plus récents d'abord (onglet « Journal matériel »),
 * avec les casques sortis dans l'autre activité. Les premières lignes du journal donnaient la liste complète
 * de la sortie (« Liste modifiée (9) : … ») : on en déduit ce qui est vraiment sorti ou rentré.
 */
export async function mouvementsMateriel(activite: Activite): Promise<Mouvement[]> {
	const res: (Mouvement & { id: string })[][] = [];
	const dehors: Record<string, Map<string, number>> = {}; // par sortie : pièce → nombre dehors
	const [journal, lignes] = await Promise.all([lireFeuille('journalMateriel', { frais: true }), lignesSorties(true)]);
	for (const l of journal) {
		const action = (l.action ?? '').trim();
		const cle = (l.cle ?? '').trim();
		const etat = (dehors[cle] ??= new Map());
		const detail = (l.detail ?? '').replace(/\s+— tout est rentré$/, '').trim();
		if (action === 'Taille de corde') {
			for (const t of detail.split(';')) {
				const [de, vers] = t.split('→').map((x) => x.trim());
				if (!vers || !etat.get(de)) continue;
				etat.set(de, etat.get(de)! - 1);
				etat.set(vers, (etat.get(vers) ?? 0) + 1);
			}
			continue;
		}
		if (action !== 'Sortie' && action !== 'Retour') continue;
		const complete = /^(?:Nouvelle sortie|Liste modifiée) \(\d+\) : /.exec(detail);
		const { pieces, quantites } = lireListe(complete ? detail.slice(complete[0].length) : detail);
		const nombres = new Map<string, number>([...pieces.map((p): [string, number] => [p, 1]), ...Object.entries(quantites)]);
		const faits: [string, number][] = []; // nombre positif : sorti ; négatif : rentré
		if (complete) {
			for (const p of new Set([...nombres.keys(), ...etat.keys()])) {
				const ecart = (nombres.get(p) ?? 0) - (etat.get(p) ?? 0);
				if (ecart) faits.push([p, ecart]);
			}
		} else for (const [p, n] of nombres) faits.push([p, action === 'Sortie' ? n : -n]);
		for (const [p, n] of faits) etat.set(p, Math.max(0, (etat.get(p) ?? 0) + n));

		const autre: Activite = /escalade/i.test(l.activite ?? '') ? 'escalade' : 'canyon';
		res.push(
			faits
				.filter(([p]) => autre === activite || estPartagee(p))
				.map(([p, n]) => ({
					id: p,
					cle,
					dehors: false,
					assignes: [],
					piece: lireCorde(p).base,
					materiel: p in quantites || estCorde(p) || Math.abs(n) > 1 ? avecNombre(p, Math.abs(n)) : p,
					sens: n > 0 ? 'Sortie' : 'Retour',
					date: (l.date ?? '').trim(),
					heure: (l.heure ?? '').trim(),
					sortie: `${(l.evenement ?? '').trim() || cle}${autre === activite ? '' : ` (${autre})`}`,
					par: (l.par ?? '').trim()
				}))
		);
	}
	const mouvements = res.reverse().flat();
	// Ce qui est encore dehors : indiqué sur la dernière sortie de la pièce (corde dont la taille a changé : même matériel).
	for (const l of lignes) {
		for (const p of [...dehorsPour(l, activite), ...(l.activite === activite ? Object.keys(l.quantitesDehors) : [])]) {
			const sorties = mouvements.filter((m) => m.cle === l.cle && m.sens === 'Sortie');
			const m = sorties.find((x) => x.id === p) ?? sorties.find((x) => x.piece === lireCorde(p).base);
			if (!m) continue;
			m.dehors = true;
			for (const a of l.assignations.filter((x) => x.piece === p)) {
				if (m.assignes.some((x) => x.email === a.email)) continue;
				// Casque sorti dans l'autre activité : le nom seulement, la demande se fait depuis cette activité.
				m.assignes.push({ nom: a.nom, email: a.email, aRendre: encoreChez(l, a.email), relance: l.activite === activite });
			}
		}
	}
	return mouvements.map(({ id: _id, ...m }) => m);
}

/** Date d'un événement (AAAA-MM-JJ) au format du Google Sheets (JJ/MM/AAAA). */
export const dateFr = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');

/** Où est une pièce sortie ; `aussi` : autre sortie où elle est notée dehors en même temps (à corriger). */
export type OuEst = { cle: string; libelle: string; prenom: string; titre: string; qui?: string; aussi?: string };

/** Une sortie dont du matériel n'est pas encore revenu. */
export type SortieOuverte = {
	cle: string;
	date: string;
	evenement: string;
	dehors: string[];
	quantitesDehors: Record<string, number>;
	assignations: Assignation[];
	sortiPar: string;
	misAJour: string;
	nombre: number;
};

/**
 * État du matériel d'une activité : où est chaque pièce numérotée sortie, combien de matériel sans numéro
 * est dehors, et les sorties pas encore entièrement revenues (les plus récentes d'abord). Un casque sorti
 * dans l'autre activité apparaît aussi dehors ici.
 */
export async function etatMateriel(
	activite: Activite,
	/** Encadrant(s) de chaque événement (« Jean Dupont, Marie Martin »), par clé. */
	encadrants: Record<string, string> = {}
): Promise<{
	inventaire: CategorieInventaire[];
	ouLes: Record<string, OuEst>;
	dehorsSansNumero: Record<string, number>;
	ouvertes: SortieOuverte[];
}> {
	const [inv, lignes] = await Promise.all([inventaire(activite), lignesSorties(true)]);
	const ouLes: Record<string, OuEst> = {};
	const dehorsSansNumero: Record<string, number> = {};
	const ouvertes: SortieOuverte[] = [];
	// Les sorties de l'activité d'abord, puis l'autre activité (pour ses casques).
	const triees = [...lignes.filter((l) => l.activite === activite), ...lignes.filter((l) => l.activite !== activite)];
	for (const l of triees) {
		const nb = l.dehors.length + Object.values(l.quantitesDehors).reduce((a, n) => a + n, 0);
		if (!nb) continue;
		// Étiquette : prénom de l'encadrant de référence et titre de la sortie.
		const prenom = prenomReference(l, encadrants);
		const titre = titrePour(l, activite);
		const libelle = [prenom, titre].filter(Boolean).join(' · ');
		for (const p of dehorsPour(l, activite)) {
			if (ouLes[p]) {
				ouLes[p].aussi = titre;
				continue;
			}
			const qui = l.assignations.find((a) => a.piece === p && !a.nombre)?.nom;
			ouLes[p] = { cle: l.cle, libelle, prenom, titre, ...(qui ? { qui } : {}) };
		}
		if (l.activite !== activite) continue;
		for (const [k, n] of Object.entries(l.quantitesDehors)) {
			const { base } = lireCorde(k);
			dehorsSansNumero[base] = (dehorsSansNumero[base] ?? 0) + n;
		}
		ouvertes.push({
			cle: l.cle,
			date: l.date,
			evenement: l.evenement,
			dehors: l.dehors,
			quantitesDehors: l.quantitesDehors,
			assignations: l.assignations,
			sortiPar: l.sortiPar,
			misAJour: l.misAJour,
			nombre: nb
		});
	}
	return { inventaire: inv, ouLes, dehorsSansNumero, ouvertes: ouvertes.reverse() };
}

/** Une corde dehors : sa taille, sa sortie, qui l'a sortie et à qui elle est assignée (vide : personne). */
export type CordeDehors = { base: string; taille: string; titre: string; par: string; assigne: string };

/**
 * Chaque corde dehors, une par une (elles n'ont pas de numéro). « Sortie par » vient du journal ; s'il est
 * illisible ou muet, de la colonne « Sorti par » de la sortie.
 */
export function cordesDehors(ouvertes: SortieOuverte[], mouvements: Mouvement[] | null): CordeDehors[] {
	return ouvertes.flatMap((o) =>
		Object.entries(o.quantitesDehors)
			.filter(([k]) => estCorde(k))
			.flatMap(([k, n]) => {
				const { base, taille } = lireCorde(k);
				const sorties = (mouvements ?? []).filter((m) => m.cle === o.cle && m.sens === 'Sortie' && m.piece === base);
				// Les plus récentes d'abord, une entrée par corde (« Corde 60 m ×2 » compte deux fois).
				const pars = sorties.flatMap((m) => {
					const [, id, nombre] = /^(.*?)(?: ×(\d+))?$/.exec(m.materiel) ?? [];
					return id === k ? Array<string>(Number(nombre ?? 1)).fill(m.par) : [];
				});
				const assignes = o.assignations.filter((a) => a.piece === k).flatMap((a) => Array<string>(a.nombre || 1).fill(a.nom));
				return Array.from({ length: n }, (_, i) => ({
					base,
					taille,
					titre: o.evenement || o.cle,
					par: pars[i] || sorties[0]?.par || o.sortiPar,
					assigne: assignes[i] ?? ''
				}));
			})
	);
}

/**
 * Donne à une personne des pièces encore dehors d'une sortie (colonne « Assigné ») : remplace ce qui lui
 * était assigné dans cette sortie. Une pièce numérotée ne va qu'à une personne ; pour le matériel sans
 * numéro, le total assigné ne dépasse pas ce qui est dehors. Renvoie une erreur lisible ou null.
 */
export async function assignerMateriel(
	cle: string,
	activite: Activite,
	personne: { email: string; nom: string },
	ids: string[],
	quantites: Record<string, number>,
	membre: Membre
): Promise<string | null> {
	const ligne = (await lignesSorties(true)).find((l) => l.cle === cle);
	if (!ligne || ligne.activite !== activite) return 'Sortie introuvable.';
	const email = personne.email.trim().toLowerCase();
	const autres = ligne.assignations.filter((a) => a.email !== email);
	const choisis = [...new Set(ids)];
	for (const id of choisis) {
		if (!ligne.dehors.includes(id)) return `${id} n’est plus dehors. Rechargez la page.`;
		const deja = autres.find((a) => a.piece === id && !a.nombre);
		if (deja) return `${id} est déjà assigné à ${deja.nom}.`;
	}
	for (const [k, n] of Object.entries(quantites)) {
		const pris = autres.filter((a) => a.piece === k && a.nombre).reduce((t, a) => t + a.nombre, 0);
		const dispo = (ligne.quantitesDehors[k] ?? 0) - pris;
		if (n > dispo) return `Il ne reste que ${Math.max(0, dispo)} ${k} à assigner.`;
	}
	const nouvelles: Assignation[] = [
		...autres,
		...choisis.map((piece) => ({ piece, nombre: 0, nom: personne.nom, email })),
		...Object.entries(quantites)
			.filter(([, n]) => n > 0)
			.map(([piece, nombre]) => ({ piece, nombre, nom: personne.nom, email }))
	];
	await modifierCellules('materielSorti', (l) => (l.cle ?? '').trim() === cle, {
		assigne: ecrireAssignations(nouvelles),
		mis_a_jour_le: maintenant()
	});
	await journaliser('Assignation', ligne, membre, `À ${personne.nom} : ${ecrireListe(choisis, quantites) || 'plus rien'}`);
	return null;
}

/** Ce qu'une personne a encore d'une sortie : « Casque EV 3 », « Dégaines ×2 ». */
const encoreChez = (l: LigneSortie, email: string): string[] =>
	l.assignations
		.filter((a) => a.email === email)
		.flatMap((a) => {
			if (!a.nombre) return l.dehors.includes(a.piece) ? [a.piece] : [];
			const n = Math.min(a.nombre, l.quantitesDehors[a.piece] ?? 0);
			return n > 0 ? [avecNombre(a.piece, n)] : [];
		});

/** Nom de qui a fait la dernière assignation à cette personne pour la sortie (onglet « Journal matériel »), ou ''. */
async function assignePar(cle: string, nom: string): Promise<string> {
	const lignes = await lireFeuille('journalMateriel', { frais: true });
	const l = lignes.findLast(
		(x) =>
			(x.action ?? '').trim() === 'Assignation' &&
			(x.cle ?? '').trim() === cle &&
			(x.detail ?? '').startsWith(`À ${nom} : `)
	);
	return (l?.par ?? '').trim();
}

/**
 * Demande par e-mail à une personne de rendre ce qu'elle a encore d'une sortie (`envoyer` fait l'envoi),
 * puis le note dans le journal. Renvoie une erreur lisible ou null.
 */
export async function demanderRetour(
	cle: string,
	activite: Activite,
	personne: { email: string; nom: string },
	membre: Membre,
	envoyer: (d: { pieces: string[]; sortie: string; date: string; assignePar: string }) => Promise<void>
): Promise<string | null> {
	const ligne = (await lignesSorties(true)).find((l) => l.cle === cle);
	if (!ligne || ligne.activite !== activite) return 'Sortie introuvable.';
	const pieces = encoreChez(ligne, personne.email.trim().toLowerCase());
	if (!pieces.length) return `${personne.nom} n’a plus de matériel de cette sortie.`;
	const par = await assignePar(cle, personne.nom).catch((e) => {
		console.error('Demande de retour : lecture du journal impossible', e);
		return '';
	});
	await envoyer({ pieces, sortie: ligne.evenement || ligne.cle, date: ligne.date, assignePar: par });
	await journaliser('Demande de retour', ligne, membre, `E-mail à ${personne.nom} : ${pieces.join(SEPARATEUR)}`);
	return null;
}

/** Matériel assigné à un membre et encore dehors (pour « Mes emprunts matériels »). */
export async function assignationsDuMembre(
	email: string
): Promise<{ date: string; sortie: string; activite: string; materiel: string; detail: string }[]> {
	const e = email.trim().toLowerCase();
	const res: { date: string; sortie: string; activite: string; materiel: string; detail: string }[] = [];
	for (const l of await lignesSorties()) {
		for (const a of l.assignations) {
			if (a.email !== e) continue;
			const encore = a.nombre
				? Math.min(a.nombre, l.quantitesDehors[a.piece] ?? 0)
				: l.dehors.includes(a.piece)
					? 1
					: 0;
			if (!encore) continue;
			const m = /^(.*?)\s+((?:MC\s+)?EV\s*\d+)$/.exec(a.piece);
			res.push({
				date: l.date,
				sortie: l.evenement,
				activite: NOM_ACTIVITE[l.activite],
				materiel: m ? m[1] : a.piece,
				detail: m ? m[2] : a.nombre && !(encore === 1 && estCorde(a.piece)) ? `×${encore}` : ''
			});
		}
	}
	return res;
}
