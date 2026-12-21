// Inscriptions aux sorties : une ligne par inscription dans l'onglet « Log Événements ».
// Le matériel choisi dans le formulaire est enregistré ici seulement : l'onglet « Adherents » n'est jamais modifié.
import { ajouterLigne, lireFeuille, modifierCellules } from './sheets.ts';
import { cleSortie, type Sortie } from './donnees.ts';
import { CHOIX_TAILLE_COMBI, normaliserEmail, type Membre } from './membres.ts';

/** Seule réponse du formulaire d'inscription pour une pièce de matériel (vide = pas besoin). */
export const BESOIN = 'J’ai besoin';

/** Matériel proposé selon le type de sortie (même liste dans la page). */
export const MATERIEL_ESCALADE = ['casque', 'descendeur', 'longe', 'baudrierEscalade'] as const;
export const MATERIEL_CANYON = ['casque', 'baudrierCanyon', 'combinaison', 'tailleCombi', 'bidon', 'sac'] as const;
type Piece = (typeof MATERIEL_ESCALADE)[number] | (typeof MATERIEL_CANYON)[number];
export type ChoixMateriel = Partial<Record<Piece, string>>;

/** « escalade », « canyon » ou null selon la colonne Activité de la sortie. */
export function typeDeSortie(activite: string): 'escalade' | 'canyon' | null {
	if (/canyon/i.test(activite)) return 'canyon';
	if (/escalade|grimpe|bloc|grande voie/i.test(activite)) return 'escalade';
	return null;
}

/**
 * Garde seulement les pièces prévues pour ce type de sortie, avec une réponse autorisée.
 * Renvoie null si une réponse n'est pas acceptée.
 */
export function validerMateriel(type: 'escalade' | 'canyon' | null, recu: unknown): ChoixMateriel | null {
	const pieces: readonly Piece[] = type === 'canyon' ? MATERIEL_CANYON : type === 'escalade' ? MATERIEL_ESCALADE : [];
	const source = recu && typeof recu === 'object' ? (recu as Record<string, unknown>) : {};
	const choix: ChoixMateriel = {};
	for (const piece of pieces) {
		const valeur = typeof source[piece] === 'string' ? (source[piece] as string).trim() : '';
		const permis: readonly string[] = piece === 'tailleCombi' ? CHOIX_TAILLE_COMBI : [BESOIN];
		if (valeur && !permis.includes(valeur)) return null;
		choix[piece] = valeur;
	}
	return choix;
}

/** Clé de la sortie d'une ligne de « Log Événements » (colonne « Clé », sinon date + titre + lieu). */
function cleDuLog(l: Record<string, string>): string {
	return (l.cle ?? '').trim() || cleSortie(l.date ?? '', l.titre_de_l_activite ?? '', l.lieu ?? '');
}

/** Une ligne de « Log Événements » est une inscription active sauf si son « Statut » vaut « Désinscrit ». */
export const INSCRIT = 'Inscrit';
export const DESINSCRIT = 'Désinscrit';
function estDesinscrit(l: Record<string, string>): boolean {
	return /^d[ée]sinscrit/i.test((l.statut ?? '').trim());
}

/** Colonne « Demandé – <Activité> – <Pièce> » de « Log Événements », une fois l'en-tête normalisé. */
const COLONNE_DEMANDE: Record<'escalade' | 'canyon', Record<string, string>> = {
	escalade: {
		casque: 'demande_escalade_casque',
		descendeur: 'demande_escalade_descendeur',
		longe: 'demande_escalade_longe',
		baudrierEscalade: 'demande_escalade_baudrier_escalade'
	},
	canyon: {
		casque: 'demande_canyon_casque',
		baudrierCanyon: 'demande_canyon_baudrier_canyon',
		combinaison: 'demande_canyon_combinaison',
		tailleCombi: 'demande_canyon_taille_de_combi',
		bidon: 'demande_canyon_bidon',
		sac: 'demande_canyon_sac'
	}
};

/**
 * Inscriptions du membre (ses propres lignes de « Log Événements » seulement) :
 * pour chaque sortie, le matériel demandé tel qu'il a été enregistré.
 */
export async function inscriptionsDetaillees(
	email: string,
	{ frais = false } = {}
): Promise<Record<string, ChoixMateriel>> {
	const e = normaliserEmail(email);
	const resultat: Record<string, ChoixMateriel> = {};
	for (const l of await lireFeuille('logSorties', { frais })) {
		if (normaliserEmail(l.email ?? '') !== e || estDesinscrit(l)) continue;
		const type = typeDeSortie(l.activite ?? '');
		const materiel: ChoixMateriel = {};
		for (const [piece, colonne] of Object.entries(type ? COLONNE_DEMANDE[type] : {})) {
			materiel[piece as Piece] = l[colonne] ?? '';
		}
		resultat[cleDuLog(l)] = materiel;
	}
	return resultat;
}

/** Clés des sorties auxquelles le membre est déjà inscrit. */
export async function inscriptionsDuMembre(email: string): Promise<string[]> {
	return Object.keys(await inscriptionsDetaillees(email));
}

/** « 2026-12-20 » → « 20/12/2026 ». */
function dateFr(iso: string): string {
	const [a, m, j] = iso.split('-');
	return a && m && j ? `${j}/${m}/${a}` : iso;
}

/** Valeurs des colonnes « Demandé – … » de l'activité de la sortie (les autres vides). */
function colonnesDemande(sortie: Sortie, materiel: ChoixMateriel): Record<string, string> {
	const type = typeDeSortie(sortie.activite);
	const valeurs: Record<string, string> = {};
	for (const t of ['escalade', 'canyon'] as const) {
		for (const [piece, colonne] of Object.entries(COLONNE_DEMANDE[t])) {
			valeurs[colonne] = t === type ? (materiel[piece as Piece] ?? '') : '';
		}
	}
	return valeurs;
}

/**
 * Inscrit le membre à la sortie, avec le matériel choisi dans le formulaire.
 * S'il a déjà une ligne pour cette sortie (désinscription précédente), elle est réutilisée :
 * « Statut » repasse à « Inscrit » et le matériel demandé est remplacé. Sinon une ligne est ajoutée.
 */
export async function inscrire(membre: Membre, sortie: Sortie, materiel: ChoixMateriel): Promise<void> {
	const e = normaliserEmail(membre.email);
	const ligneExistante = (await lireFeuille('logSorties', { frais: true })).some(
		(l) => normaliserEmail(l.email ?? '') === e && cleDuLog(l) === sortie.cle
	);
	if (ligneExistante) {
		await modifierCellules(
			'logSorties',
			(l) => normaliserEmail(l.email ?? '') === e && cleDuLog(l) === sortie.cle,
			{ statut: INSCRIT, ...colonnesDemande(sortie, materiel) }
		);
		return;
	}
	const type = typeDeSortie(sortie.activite);
	const esc = type === 'escalade' ? materiel : {};
	const can = type === 'canyon' ? materiel : {};
	await ajouterLigne('logSorties', [
		sortie.cle, // colonne « Clé » : la même que dans l'onglet « Evenements »
		INSCRIT, // colonne « Statut »
		membre.nom,
		membre.prenom,
		membre.email,
		dateFr(sortie.date),
		sortie.activite,
		sortie.nom || sortie.lieu,
		sortie.lieu,
		sortie.niveau,
		// Matériel demandé – Escalade (les colonnes « Confié – … » et « Rendu – … » qui suivent sont remplies par le club)
		esc.casque ?? '',
		esc.descendeur ?? '',
		esc.longe ?? '',
		esc.baudrierEscalade ?? '',
		// Matériel demandé – Canyon
		can.casque ?? '',
		can.baudrierCanyon ?? '',
		can.combinaison ?? '',
		can.tailleCombi ?? '',
		can.bidon ?? '',
		can.sac ?? ''
	]);
}

/**
 * Met à jour le matériel demandé d'une inscription existante (ligne du membre pour cette sortie
 * dans « Log Événements »). Seules les colonnes « Demandé – … » de l'activité de la sortie sont écrites ;
 * les colonnes « Confié – … » et « Rendu – … » ne sont jamais touchées.
 */
export async function modifierInscription(email: string, sortie: Sortie, materiel: ChoixMateriel): Promise<void> {
	const type = typeDeSortie(sortie.activite);
	if (!type) return;
	const e = normaliserEmail(email);
	const cle = sortie.cle;
	const valeurs: Record<string, string> = {};
	for (const [piece, colonne] of Object.entries(COLONNE_DEMANDE[type])) {
		valeurs[colonne] = materiel[piece as Piece] ?? '';
	}
	await modifierCellules(
		'logSorties',
		(l) =>
			normaliserEmail(l.email ?? '') === e &&
			cleDuLog(l) === cle,
		valeurs
	);
}

/**
 * Désinscrit le membre : « Statut » de sa ligne pour cette sortie passe à « Désinscrit »
 * et toutes les colonnes « Demandé – … » sont vidées (la ligne est gardée).
 */
export async function desinscrire(email: string, sortie: Sortie): Promise<void> {
	const e = normaliserEmail(email);
	await modifierCellules(
		'logSorties',
		(l) => normaliserEmail(l.email ?? '') === e && cleDuLog(l) === sortie.cle,
		// Le matériel demandé est effacé ; les colonnes « Confié – … » et « Rendu – … » ne sont pas touchées.
		{ statut: DESINSCRIT, ...colonnesDemande(sortie, {}) }
	);
}

/** Libellé de chaque pièce, pour l'affichage. */
const LIBELLE_PIECE: Record<string, string> = {
	casque: 'Casque',
	descendeur: 'Assureur + Mousqueton',
	longe: 'Longe',
	baudrierEscalade: 'Baudrier escalade',
	baudrierCanyon: 'Baudrier canyon',
	combinaison: 'Combinaison',
	tailleCombi: 'Taille de combi',
	bidon: 'Bidon',
	sac: 'Sac'
};

export type EmpruntEnCours = {
	date: string; // telle qu'écrite dans « Log Événements »
	sortie: string;
	activite: string;
	materiel: string;
	detail: string; // valeur de la colonne « Confié – … » quand elle dit plus que « oui »
};

/**
 * Matériel prêté au membre et pas encore rendu, d'après ses lignes de « Log Événements » :
 * une pièce est en prêt si sa colonne « Confié – <Activité> – <Pièce> » est remplie
 * et que la colonne « Rendu – <Activité> – <Pièce> » correspondante est vide.
 */
export async function empruntsEnCours(email: string): Promise<EmpruntEnCours[]> {
	const e = normaliserEmail(email);
	const resultat: EmpruntEnCours[] = [];
	for (const l of await lireFeuille('logSorties')) {
		if (normaliserEmail(l.email ?? '') !== e) continue;
		for (const type of ['escalade', 'canyon'] as const) {
			for (const [piece, demande] of Object.entries(COLONNE_DEMANDE[type])) {
				const confie = (l[demande.replace(/^demande_/, 'confie_')] ?? '').trim();
				const rendu = (l[demande.replace(/^demande_/, 'rendu_')] ?? '').trim();
				if (!confie || rendu) continue;
				resultat.push({
					date: l.date ?? '',
					sortie: l.titre_de_l_activite || l.lieu || '',
					activite: l.activite ?? '',
					materiel: LIBELLE_PIECE[piece] ?? piece,
					detail: /^(oui|x|✓|ok|1|true|vrai)$/i.test(confie) ? '' : confie
				});
			}
		}
	}
	return resultat;
}

/** Pièces de matériel d'un type de sortie, avec leur libellé (pour l'espace encadrant). */
export function piecesDe(type: 'escalade' | 'canyon'): { piece: Piece; libelle: string }[] {
	return (type === 'canyon' ? MATERIEL_CANYON : MATERIEL_ESCALADE).map((piece) => ({
		piece,
		libelle: LIBELLE_PIECE[piece] ?? piece
	}));
}

export type Participant = {
	email: string;
	nom: string;
	prenom: string;
	demande: ChoixMateriel; // colonnes « Demandé – … »
	confie: ChoixMateriel; // colonnes « Confié – … »
	rendu: ChoixMateriel; // colonnes « Rendu – … »
};

/** Personnes inscrites à une sortie (lignes « Inscrit » de « Log Événements »), par ordre alphabétique. */
export async function participants(sortie: Sortie): Promise<Participant[]> {
	const type = typeDeSortie(sortie.activite);
	const colonnes = type ? COLONNE_DEMANDE[type] : {};
	const lire = (l: Record<string, string>, prefixe: string) => {
		const choix: ChoixMateriel = {};
		for (const [piece, demande] of Object.entries(colonnes)) {
			choix[piece as Piece] = (l[demande.replace(/^demande_/, prefixe)] ?? '').trim();
		}
		return choix;
	};
	return (await lireFeuille('logSorties', { frais: true }))
		.filter((l) => cleDuLog(l) === sortie.cle && !estDesinscrit(l))
		.map((l) => ({
			email: normaliserEmail(l.email ?? ''),
			nom: l.nom ?? '',
			prenom: l.prenom ?? '',
			demande: lire(l, 'demande_'),
			confie: lire(l, 'confie_'),
			rendu: lire(l, 'rendu_')
		}))
		.sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr'));
}

/** Valeur écrite dans une colonne « Confié – … » quand la pièce est remise. */
export const CONFIE = 'Oui';

/**
 * Enregistre le matériel confié à un participant pour cette sortie, et ce qu'il a rendu :
 * seules les colonnes « Confié – … » et « Rendu – … » de l'activité sont écrites
 * (« Oui », ou la taille pour la combinaison ; vide = non confié / pas encore rendu).
 * Une pièce non confiée ne peut pas être rendue. Les colonnes « Demandé » ne sont jamais modifiées.
 */
export async function confierMateriel(
	email: string,
	sortie: Sortie,
	confie: ChoixMateriel,
	rendu: ChoixMateriel = {}
): Promise<void> {
	const type = typeDeSortie(sortie.activite);
	if (!type) throw new Error('Pas de matériel pour ce type de sortie');
	const e = normaliserEmail(email);
	const valeurs: Record<string, string> = {};
	for (const [piece, demande] of Object.entries(COLONNE_DEMANDE[type])) {
		const valeurConfie = confie[piece as Piece] ?? '';
		valeurs[demande.replace(/^demande_/, 'confie_')] = valeurConfie;
		valeurs[demande.replace(/^demande_/, 'rendu_')] = valeurConfie ? (rendu[piece as Piece] ?? '') : '';
	}
	await modifierCellules(
		'logSorties',
		(l) => normaliserEmail(l.email ?? '') === e && cleDuLog(l) === sortie.cle && !estDesinscrit(l),
		valeurs
	);
}

/** Nombre d'inscriptions actives (hors « Désinscrit ») par clé d'événement, en une seule lecture. */
export async function nombresInscrits(): Promise<Record<string, number>> {
	const compte: Record<string, number> = {};
	for (const l of await lireFeuille('logSorties', { frais: true })) {
		if (estDesinscrit(l)) continue;
		const cle = cleDuLog(l);
		if (cle) compte[cle] = (compte[cle] ?? 0) + 1;
	}
	return compte;
}

/**
 * Participants de chaque sortie, pour les cartes de l'espace membres : seulement « Prénom N. »
 * (initiale du nom), jamais l'e-mail ni le nom complet. Inscriptions actives seulement, par ordre alphabétique.
 */
export async function participantsParSortie(): Promise<Record<string, string[]>> {
	const liste: Record<string, string[]> = {};
	for (const l of await lireFeuille('logSorties')) {
		if (estDesinscrit(l)) continue;
		const cle = cleDuLog(l);
		const prenom = (l.prenom ?? '').trim();
		const initiale = (l.nom ?? '').trim().charAt(0).toLocaleUpperCase('fr-FR');
		const nom = [prenom, initiale ? `${initiale}.` : ''].filter(Boolean).join(' ');
		if (cle && nom) (liste[cle] ??= []).push(nom);
	}
	for (const noms of Object.values(liste)) noms.sort((a, b) => a.localeCompare(b, 'fr'));
	return liste;
}
