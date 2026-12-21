// Espace membres : identification par e-mail + numéro de licence FFME,
// à partir de l'onglet « Adherents » du classeur (colonnes Nom, Prenom, Email, Tel,
// Licence, Status, Encadrant Escalade, Encadrant Canyon).
//
// La session est un cookie signé (HMAC-SHA256) qui ne contient que l'e-mail et une date
// d'expiration. À chaque visite, le membre est relu dans le classeur : retirer une ligne
// de l'onglet suffit à couper l'accès (dans la minute, à cause du cache).
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import * as env from '$app/env/private';
import { lireFeuille, modifierCellule, sheetsConfigure } from './sheets.ts';

export type Membre = {
	nom: string;
	prenom: string;
	email: string;
	licence: string;
	covoiturage: string;
	preferencesAlimentaires: string;
	photo: string;
	encadrantSoiree: boolean;
	encadrantEscalade: boolean;
	encadrantCanyon: boolean;
};

export const COOKIE_SESSION = 'ev_session';
export const DUREE_SESSION_S = 8 * 60 * 60; // 8 heures

export const normaliserEmail = (email: string) => email.trim().toLowerCase();
const normaliserLicence = (licence: string) => licence.replace(/\s+/g, '').toUpperCase();
const oui = (valeur: string) => /^(oui|x|yes|vrai|true|1)$/i.test(valeur.trim());

/**
 * Colonne « Photo » : un lien de partage Google Drive (drive.google.com/file/d/…/view) est une page,
 * pas une image. On le transforme en adresse d'image directe (petite taille). La photo doit être
 * partagée « Tous les utilisateurs disposant du lien ». Toute autre adresse https est gardée telle
 * quelle ; le reste est ignoré.
 */
function adressePhoto(valeur: string): string {
	const lien = valeur.trim();
	const idDrive =
		lien.match(/drive\.google\.com\/file\/d\/([\w-]{20,})/)?.[1] ??
		lien.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:.*&)?id=([\w-]{20,})/)?.[1];
	if (idDrive) return `https://lh3.googleusercontent.com/d/${idDrive}=w160`;
	return /^https:\/\/[^\s"'<>]+$/.test(lien) ? lien : '';
}

function versMembre(l: Record<string, string>): Membre {
	return {
		nom: l.nom ?? '',
		prenom: l.prenom ?? '',
		email: normaliserEmail(l.email ?? ''),
		licence: (l.licence ?? '').trim(),
		covoiturage: (l.covoiturage ?? l.lieu_de_covoiturage_habituel ?? '').trim(),
		preferencesAlimentaires: (l.preferences_alimentaires ?? '').trim(),
		photo: adressePhoto(l.photo ?? ''),
		encadrantSoiree: oui(l.encadrant_soiree ?? ''),
		encadrantEscalade: oui(l.encadrant_escalade ?? ''),
		encadrantCanyon: oui(l.encadrant_canyon ?? '')
	};
}

/** Comparaison à durée constante (évite de deviner un numéro caractère par caractère). */
function egaux(a: string, b: string): boolean {
	const ha = createHash('sha256').update(a).digest();
	const hb = createHash('sha256').update(b).digest();
	return timingSafeEqual(ha, hb);
}

export function espaceMembresConfigure(): boolean {
	return sheetsConfigure('adherents') && Boolean(cleSession());
}

/** Vérifie l'e-mail et le numéro de licence. Renvoie le membre, ou null. */
export async function verifierIdentifiants(email: string, licence: string): Promise<Membre | null> {
	const e = normaliserEmail(email);
	const l = normaliserLicence(licence);
	if (!e || !l) return null;
	const lignes = await lireFeuille('adherents');
	let trouve: Membre | null = null;
	for (const ligne of lignes) {
		const bonEmail = normaliserEmail(ligne.email ?? '') === e;
		const licenceAttendue = normaliserLicence(ligne.licence ?? '');
		// On compare toujours la licence, même si l'e-mail ne correspond pas, pour un temps de réponse égal.
		const bonneLicence = licenceAttendue !== '' && egaux(licenceAttendue, l);
		if (bonEmail && bonneLicence && !trouve) trouve = versMembre(ligne);
	}
	return trouve;
}

/** Relit le membre d'après son e-mail (session déjà ouverte). */
export async function trouverMembre(email: string): Promise<Membre | null> {
	const e = normaliserEmail(email);
	const ligne = (await lireFeuille('adherents')).find((l) => normaliserEmail(l.email ?? '') === e);
	return ligne ? versMembre(ligne) : null;
}

// --- Session signée ---

function cleSession(): Buffer | null {
	if (env.SESSION_SECRET) return createHash('sha256').update(env.SESSION_SECRET).digest();
	if (env.GOOGLE_PRIVATE_KEY) return createHash('sha256').update('ev-session:' + env.GOOGLE_PRIVATE_KEY).digest();
	return null;
}

export function creerSession(email: string): string {
	const cle = cleSession();
	if (!cle) throw new Error('Clé de session indisponible');
	const contenu = Buffer.from(
		JSON.stringify({ e: normaliserEmail(email), x: Math.floor(Date.now() / 1000) + DUREE_SESSION_S })
	).toString('base64url');
	const signature = createHmac('sha256', cle).update(contenu).digest('base64url');
	return `${contenu}.${signature}`;
}

/** Renvoie l'e-mail de la session si le cookie est authentique et non expiré. */
export function lireSession(jeton: string | undefined): string | null {
	const cle = cleSession();
	if (!jeton || !cle) return null;
	const [contenu, signature] = jeton.split('.');
	if (!contenu || !signature) return null;
	const attendue = createHmac('sha256', cle).update(contenu).digest('base64url');
	if (!egaux(attendue, signature)) return null;
	try {
		const { e, x } = JSON.parse(Buffer.from(contenu, 'base64url').toString()) as { e?: string; x?: number };
		if (!e || !x || x < Date.now() / 1000) return null;
		return e;
	} catch {
		return null;
	}
}

// --- Limitation des essais (par e-mail et par adresse IP) ---
// Mémoire du serveur : sur Vercel, chaque instance a la sienne. C'est un frein, pas un verrou absolu.

// 5 essais ratés par adresse e-mail ; 20 par adresse IP, car plusieurs membres peuvent
// partager la même connexion (Wi-Fi de la salle, box familiale).
const FENETRE_MS = 15 * 60 * 1000;
const echecs = new Map<string, { nombre: number; debut: number }>();
const essaisMax = (cle: string) => (cle.startsWith('ip:') ? 20 : 5);

export function estBloque(...cles: string[]): boolean {
	const maintenant = Date.now();
	return cles.some((c) => {
		const e = echecs.get(c);
		if (!e) return false;
		if (maintenant - e.debut > FENETRE_MS) {
			echecs.delete(c);
			return false;
		}
		return e.nombre >= essaisMax(c);
	});
}

export function noterEchec(...cles: string[]): void {
	const maintenant = Date.now();
	for (const c of cles) {
		const e = echecs.get(c);
		if (!e || maintenant - e.debut > FENETRE_MS) echecs.set(c, { nombre: 1, debut: maintenant });
		else e.nombre++;
	}
}

export function effacerEchecs(...cles: string[]): void {
	for (const c of cles) echecs.delete(c);
}

/** Réponses possibles pour chaque pièce de matériel. */
/** Tailles de combinaison proposées. */
export const CHOIX_TAILLE_COMBI = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6'] as const;

/** Seule réponse enregistrée pour le matériel ; une case vide (« Non renseigné ») veut dire « équipé ». */
export const CHOIX_MATERIEL = ['Je ne suis pas équipé(e)'] as const;

/** Valeur affichée : les anciennes réponses « équipé » comptent comme « Non renseigné » (case vide). */
function reponseMateriel(valeur: string | undefined): string {
	const v = (valeur ?? '').trim();
	return /^je suis équipé/i.test(v) ? '' : v;
}

/**
 * Champs que le membre peut modifier lui-même depuis le back office.
 * feuille = onglet où écrire ; colonnes = en-têtes acceptés ; max = longueur ; choix = valeurs permises.
 */
const texte = (feuille: 'adherents', colonnes: string[], max: number) =>
	({ feuille, colonnes, max, choix: null }) as const;
const materiel = (colonne: string) =>
	({ feuille: 'adherents', colonnes: [colonne], max: 60, choix: CHOIX_MATERIEL }) as const;

export const CHAMPS_MODIFIABLES = {
	covoiturage: texte('adherents', ['covoiturage', 'lieu_de_covoiturage_habituel'], 120),
	preferencesAlimentaires: texte('adherents', ['preferences_alimentaires'], 200),
	tailleCombi: { feuille: 'adherents', colonnes: ['taille_de_combi', 'taille_combi'], max: 30, choix: CHOIX_TAILLE_COMBI },
	casque: materiel('casque'),
	descendeur: materiel('descendeur'),
	longe: materiel('longe'),
	baudrierEscalade: materiel('baudrier_escalade'),
	baudrierCanyon: materiel('baudrier_canyon'),
	combinaison: materiel('combinaison'),
	bidon: materiel('bidon'),
	sac: materiel('sac')
} as const;
export type ChampModifiable = keyof typeof CHAMPS_MODIFIABLES;

export function estChampModifiable(champ: string): champ is ChampModifiable {
	return Object.hasOwn(CHAMPS_MODIFIABLES, champ);
}

/** Vérifie la valeur saisie. Renvoie un message d'erreur, ou null si elle est acceptable. */
export function erreurValeur(champ: ChampModifiable, valeur: string): string | null {
	const regle = CHAMPS_MODIFIABLES[champ];
	if (regle.choix && valeur !== '' && !(regle.choix as readonly string[]).includes(valeur)) {
		return 'Choix non valide.';
	}
	if (valeur.length > regle.max) return `${regle.max} caractères au maximum.`;
	return null;
}

/** Enregistre un champ du membre connecté, uniquement sur sa propre ligne (repérée par son e-mail). */
export async function enregistrerChamp(email: string, champ: ChampModifiable, valeur: string): Promise<void> {
	const e = normaliserEmail(email);
	const regle = CHAMPS_MODIFIABLES[champ];
	await modifierCellule(
		regle.feuille,
		(l) => normaliserEmail(l.email ?? '') === e,
		[...regle.colonnes],
		valeur
	);
}

/** Matériel noté pour le membre dans l'onglet « Adherents ». */
export type Materiel = {
	casque: string;
	descendeur: string;
	longe: string;
	baudrierEscalade: string;
	baudrierCanyon: string;
	combinaison: string;
	tailleCombi: string;
	bidon: string;
	sac: string;
};

/** Matériel du membre (onglet « Adherents »), retrouvé par son e-mail. Null si absent. */
export async function materielDuMembre(email: string, { frais = false } = {}): Promise<Materiel | null> {
	const e = normaliserEmail(email);
	const l = (await lireFeuille('adherents', { frais })).find((ligne) => normaliserEmail(ligne.email ?? '') === e);
	if (!l) return null;
	return {
		casque: reponseMateriel(l.casque),
		descendeur: reponseMateriel(l.descendeur),
		longe: reponseMateriel(l.longe),
		baudrierEscalade: reponseMateriel(l.baudrier_escalade),
		baudrierCanyon: reponseMateriel(l.baudrier_canyon),
		combinaison: reponseMateriel(l.combinaison),
		tailleCombi: (l.taille_de_combi ?? l.taille_combi ?? '').trim(),
		bidon: reponseMateriel(l.bidon),
		sac: reponseMateriel(l.sac)
	};
}

/**
 * Encadrants du club (« Oui » dans une colonne « Encadrant … » de « Adherents ») : « Prénom Nom »,
 * par ordre alphabétique. Sert aux cases à cocher « Encadrants » des événements.
 */
export async function listerEncadrants(): Promise<string[]> {
	const noms = (await lireFeuille('adherents'))
		.map(versMembre)
		.filter((m) => m.encadrantSoiree || m.encadrantEscalade || m.encadrantCanyon)
		.map((m) => `${m.prenom} ${m.nom}`.trim())
		.filter(Boolean);
	return [...new Set(noms)].sort((a, b) => a.localeCompare(b, 'fr'));
}

/** Tous les adhérents (« Prénom Nom » et e-mail), par ordre alphabétique : pour assigner du matériel. */
export async function listerMembres(): Promise<{ email: string; nom: string }[]> {
	const vus = new Set<string>();
	return (await lireFeuille('adherents'))
		.map(versMembre)
		.filter((m) => m.email && !vus.has(m.email) && vus.add(m.email))
		.map((m) => ({ email: m.email, nom: `${m.prenom} ${m.nom}`.trim() || m.email }))
		.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
