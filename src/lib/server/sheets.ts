// Accès à Google Sheets par l'API REST, avec un compte de service Google.
// Les identifiants viennent des variables d'environnement (réglages Vercel), jamais du code.
import { createSign } from 'node:crypto';
import * as env from '$app/env/private';

export type Ligne = Record<string, string>;

/** Les feuilles utilisées par le site. Chacune peut vivre dans son propre classeur. */
export const FEUILLES = {
	sorties: { onglet: 'Evenements', variable: 'SHEET_ID_SORTIES' },
	tarifs: { onglet: 'Tarifs', variable: 'SHEET_ID_TARIFS' },
	formulaire: { onglet: 'Formulaire de contact', variable: 'SHEET_ID_FORMULAIRE' },
	adherents: { onglet: 'Adherents', variable: 'SHEET_ID_ADHERENTS' },
	// Fichier des inscriptions (HelloAsso), en lecture seule : sert à la synchronisation des adhérents.
	inscriptions: { onglet: 'Feuille1', variable: 'SHEET_ID_INSCRIPTIONS' },
	licences: { onglet: 'Licences saisies', variable: 'SHEET_ID_INSCRIPTIONS' },
	logSorties: { onglet: 'Log Événements', variable: 'SHEET_ID_ADHERENTS' },
	materielCanyon: { onglet: 'Matériel canyon', variable: 'SHEET_ID_SORTIES' },
	materielEscalade: { onglet: 'Matériel escalade', variable: 'SHEET_ID_SORTIES' },
	materielSorti: { onglet: 'Matériel sorti', variable: 'SHEET_ID_SORTIES' },
	journalMateriel: { onglet: 'Journal matériel', variable: 'SHEET_ID_SORTIES' }
} as const;

/** Nom d'onglet pour une plage A1 : entre apostrophes, pour les noms avec espaces ou accents. */
function ongletA1(onglet: string): string {
	return `'${onglet.replace(/'/g, "''")}'`;
}

export type NomFeuille = keyof typeof FEUILLES;

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DUREE_CACHE_MS = 30 * 1000; // 30 s : avec le cache Vercel, une modification du Sheet apparaît en 1 minute environ.

function cle(): string {
	// Vercel stocke les retours à la ligne de la clé sous forme de « \n » littéraux.
	return (env.GOOGLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n');
}

/** Identifiant du classeur pour une feuille : son propre ID s'il est défini, sinon l'ID commun. */
function classeur(nom: NomFeuille): string | undefined {
	return (env as Record<string, string | undefined>)[FEUILLES[nom].variable] || env.GOOGLE_SHEET_ID || undefined;
}

export function sheetsConfigure(nom?: NomFeuille): boolean {
	const base = Boolean(env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_PRIVATE_KEY);
	return nom ? base && Boolean(classeur(nom)) : base;
}

let jeton: { valeur: string; expire: number } | null = null;

async function jetonAcces(): Promise<string> {
	if (jeton && jeton.expire > Date.now() + 60_000) return jeton.valeur;

	const maintenant = Math.floor(Date.now() / 1000);
	const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
	const entete = b64({ alg: 'RS256', typ: 'JWT' });
	const contenu = b64({
		iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
		scope: SCOPE,
		aud: 'https://oauth2.googleapis.com/token',
		iat: maintenant,
		exp: maintenant + 3600
	});
	const signature = createSign('RSA-SHA256').update(`${entete}.${contenu}`).sign(cle(), 'base64url');

	const reponse = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
			assertion: `${entete}.${contenu}.${signature}`
		})
	});
	if (!reponse.ok) throw new Error(`Authentification Google refusée (${reponse.status})`);
	const json = (await reponse.json()) as { access_token: string; expires_in: number };
	jeton = { valeur: json.access_token, expire: Date.now() + json.expires_in * 1000 };
	return jeton.valeur;
}

/** « Début », « début », « DEBUT » → « debut » : les en-têtes de colonnes sont tolérants. */
function normaliser(entete: string): string {
	return entete
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_|_$/g, '');
}

const cache = new Map<NomFeuille, { lignes: Ligne[]; expire: number }>();

/**
 * Lit une feuille et renvoie une liste d'objets, la première ligne servant d'en-têtes.
 * `frais` : ignore le cache (pour une donnée qui doit refléter le classeur à l'instant même).
 */
export async function lireFeuille(nom: NomFeuille, { frais = false } = {}): Promise<Ligne[]> {
	const enCache = cache.get(nom);
	if (!frais && enCache && enCache.expire > Date.now()) return enCache.lignes;

	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) return [];

	const plage = encodeURIComponent(`${ongletA1(FEUILLES[nom].onglet)}!A:ZZ`);
	const reponse = await fetch(`${API}/${id}/values/${plage}?valueRenderOption=FORMATTED_VALUE`, {
		headers: { authorization: `Bearer ${await jetonAcces()}` }
	});
	if (!reponse.ok) throw new Error(`Lecture de la feuille ${FEUILLES[nom].onglet} impossible (${reponse.status})`);

	const { values = [] } = (await reponse.json()) as { values?: string[][] };
	const [entetes = [], ...donnees] = values;
	const cles = entetes.map(normaliser);
	const lignes = donnees
		.filter((ligne) => ligne.some((cellule) => String(cellule ?? '').trim() !== ''))
		.map((ligne) => Object.fromEntries(cles.map((c, i) => [c, String(ligne[i] ?? '').trim()])));

	cache.set(nom, { lignes, expire: Date.now() + DUREE_CACHE_MS });
	return lignes;
}

/** Ajoute une ligne à la fin d'une feuille. Les valeurs sont écrites telles quelles (pas de formules). */
export async function ajouterLigne(nom: NomFeuille, valeurs: string[]): Promise<void> {
	await ajouterLignes(nom, [valeurs]);
}

async function ajouterLignes(nom: NomFeuille, lignes: string[][]): Promise<void> {
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) throw new Error('Google Sheets n’est pas configuré');

	const plage = encodeURIComponent(`${ongletA1(FEUILLES[nom].onglet)}!A:Z`);
	const reponse = await fetch(
		`${API}/${id}/values/${plage}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
		{
			method: 'POST',
			headers: {
				authorization: `Bearer ${await jetonAcces()}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify({ values: lignes })
		}
	);
	if (!reponse.ok) throw new Error(`Écriture dans la feuille ${FEUILLES[nom].onglet} impossible (${reponse.status})`);
	cache.delete(nom); // la prochaine lecture verra la nouvelle ligne
}

/**
 * Ajoute une ligne en plaçant chaque valeur sous l'en-tête correspondant (en-têtes normalisés),
 * quel que soit l'ordre des colonnes dans l'onglet. Une colonne inconnue provoque une erreur.
 */
export async function ajouterLigneNommee(nom: NomFeuille, valeurs: Record<string, string>): Promise<void> {
	await ajouterLignesNommees(nom, [valeurs]);
}

/** Comme ajouterLigneNommee, pour plusieurs lignes en une seule écriture. */
export async function ajouterLignesNommees(nom: NomFeuille, lignes: Record<string, string>[]): Promise<void> {
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) throw new Error('Google Sheets n’est pas configuré');
	const onglet = FEUILLES[nom].onglet;
	const lecture = await fetch(`${API}/${id}/values/${encodeURIComponent(`${ongletA1(onglet)}!1:1`)}`, {
		headers: { authorization: `Bearer ${await jetonAcces()}` }
	});
	if (!lecture.ok) throw new Error(`Lecture de la feuille ${onglet} impossible (${lecture.status})`);
	const { values = [] } = (await lecture.json()) as { values?: string[][] };
	const cles = (values[0] ?? []).map(normaliser);
	for (const colonne of new Set(lignes.flatMap((l) => Object.keys(l)))) {
		if (!cles.includes(colonne)) throw new Error(`Colonne « ${colonne} » absente de la feuille ${onglet}`);
	}
	await ajouterLignes(nom, lignes.map((l) => cles.map((c) => l[c] ?? '')));
}

/** Lettre de colonne Google Sheets : 0 → A, 25 → Z, 26 → AA. */
function lettreColonne(index: number): string {
	let n = index + 1;
	let lettres = '';
	while (n > 0) {
		const reste = (n - 1) % 26;
		lettres = String.fromCharCode(65 + reste) + lettres;
		n = Math.floor((n - 1) / 26);
	}
	return lettres;
}

/**
 * Modifie une seule cellule : la colonne dont l'en-tête vaut `colonne` (une des formes acceptées),
 * sur la première ligne pour laquelle `estLaLigne` répond vrai. Lecture fraîche, sans cache,
 * pour viser la bonne ligne même si le classeur vient d'être trié. Valeur écrite telle quelle (RAW).
 */
export async function modifierCellule(
	nom: NomFeuille,
	estLaLigne: (ligne: Ligne) => boolean,
	colonnes: string[],
	valeur: string
): Promise<void> {
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) throw new Error('Google Sheets n’est pas configuré');
	const onglet = FEUILLES[nom].onglet;
	const jetonCourant = await jetonAcces();

	const lecture = await fetch(
		`${API}/${id}/values/${encodeURIComponent(`${ongletA1(onglet)}!A:ZZ`)}?valueRenderOption=FORMATTED_VALUE`,
		{ headers: { authorization: `Bearer ${jetonCourant}` } }
	);
	if (!lecture.ok) throw new Error(`Lecture de la feuille ${onglet} impossible (${lecture.status})`);
	const { values = [] } = (await lecture.json()) as { values?: string[][] };
	const [entetes = [], ...donnees] = values;
	const cles = entetes.map(normaliser);

	const indexColonne = cles.findIndex((c) => colonnes.includes(c));
	if (indexColonne < 0) throw new Error(`Colonne « ${colonnes[0]} » absente de la feuille ${onglet}`);

	const indexLigne = donnees.findIndex((ligne) =>
		estLaLigne(Object.fromEntries(cles.map((c, i) => [c, String(ligne[i] ?? '').trim()])))
	);
	if (indexLigne < 0) throw new Error(`Ligne introuvable dans la feuille ${onglet}`);

	// +2 : les lignes commencent à 1 et la ligne 1 contient les en-têtes.
	const cellule = `${ongletA1(onglet)}!${lettreColonne(indexColonne)}${indexLigne + 2}`;
	const ecriture = await fetch(`${API}/${id}/values/${encodeURIComponent(cellule)}?valueInputOption=RAW`, {
		method: 'PUT',
		headers: { authorization: `Bearer ${jetonCourant}`, 'content-type': 'application/json' },
		body: JSON.stringify({ values: [[valeur]] })
	});
	if (!ecriture.ok) throw new Error(`Écriture dans la feuille ${onglet} impossible (${ecriture.status})`);

	cache.delete(nom); // la prochaine lecture verra la nouvelle valeur tout de suite
}

/**
 * Modifie plusieurs cellules d'une même ligne en une seule écriture : `valeurs` associe
 * l'en-tête normalisé de chaque colonne à sa nouvelle valeur. La ligne visée est la première
 * pour laquelle `estLaLigne` répond vrai. Lecture fraîche, sans cache ; valeurs écrites telles quelles (RAW).
 */
export async function modifierCellules(
	nom: NomFeuille,
	estLaLigne: (ligne: Ligne) => boolean,
	valeurs: Record<string, string>
): Promise<void> {
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) throw new Error('Google Sheets n’est pas configuré');
	const onglet = FEUILLES[nom].onglet;
	const jetonCourant = await jetonAcces();

	const lecture = await fetch(
		`${API}/${id}/values/${encodeURIComponent(`${ongletA1(onglet)}!A:ZZ`)}?valueRenderOption=FORMATTED_VALUE`,
		{ headers: { authorization: `Bearer ${jetonCourant}` } }
	);
	if (!lecture.ok) throw new Error(`Lecture de la feuille ${onglet} impossible (${lecture.status})`);
	const { values = [] } = (await lecture.json()) as { values?: string[][] };
	const [entetes = [], ...donnees] = values;
	const cles = entetes.map(normaliser);

	const indexLigne = donnees.findIndex((ligne) =>
		estLaLigne(Object.fromEntries(cles.map((c, i) => [c, String(ligne[i] ?? '').trim()])))
	);
	if (indexLigne < 0) throw new Error(`Ligne introuvable dans la feuille ${onglet}`);

	const data = Object.entries(valeurs).map(([colonne, valeur]) => {
		const indexColonne = cles.indexOf(colonne);
		if (indexColonne < 0) throw new Error(`Colonne « ${colonne} » absente de la feuille ${onglet}`);
		// +2 : les lignes commencent à 1 et la ligne 1 contient les en-têtes.
		return { range: `${ongletA1(onglet)}!${lettreColonne(indexColonne)}${indexLigne + 2}`, values: [[valeur]] };
	});
	const ecriture = await fetch(`${API}/${id}/values:batchUpdate`, {
		method: 'POST',
		headers: { authorization: `Bearer ${jetonCourant}`, 'content-type': 'application/json' },
		body: JSON.stringify({ valueInputOption: 'RAW', data })
	});
	if (!ecriture.ok) throw new Error(`Écriture dans la feuille ${onglet} impossible (${ecriture.status})`);

	cache.delete(nom);
}

/**
 * Numérote automatiquement une colonne d'identifiants (ex. « Clé » : S-001, S-002…) :
 * chaque ligne non vide qui n'a pas encore de valeur reçoit le numéro suivant le plus grand existant.
 * Une clé attribuée n'est jamais modifiée. Renvoie le nombre de clés ajoutées.
 */
export async function numeroterColonne(nom: NomFeuille, colonne: string, prefixe: string): Promise<number> {
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) return 0;
	const onglet = FEUILLES[nom].onglet;
	const jetonCourant = await jetonAcces();
	const lecture = await fetch(
		`${API}/${id}/values/${encodeURIComponent(`${ongletA1(onglet)}!A:ZZ`)}?valueRenderOption=FORMATTED_VALUE`,
		{ headers: { authorization: `Bearer ${jetonCourant}` } }
	);
	if (!lecture.ok) throw new Error(`Lecture de la feuille ${onglet} impossible (${lecture.status})`);
	const { values = [] } = (await lecture.json()) as { values?: string[][] };
	const [entetes = [], ...donnees] = values;
	const indexColonne = entetes.map(normaliser).indexOf(colonne);
	if (indexColonne < 0) return 0;

	const motif = new RegExp(`^${prefixe}(\\d+)$`);
	let max = 0;
	for (const ligne of donnees) {
		const m = String(ligne[indexColonne] ?? '').trim().match(motif);
		if (m) max = Math.max(max, Number(m[1]));
	}
	const data: { range: string; values: string[][] }[] = [];
	donnees.forEach((ligne, i) => {
		const remplie = ligne.some((c, j) => j !== indexColonne && String(c ?? '').trim() !== '');
		if (remplie && !String(ligne[indexColonne] ?? '').trim()) {
			const cle = `${prefixe}${String(++max).padStart(3, '0')}`;
			data.push({ range: `${ongletA1(onglet)}!${lettreColonne(indexColonne)}${i + 2}`, values: [[cle]] });
		}
	});
	if (!data.length) return 0;
	const ecriture = await fetch(`${API}/${id}/values:batchUpdate`, {
		method: 'POST',
		headers: { authorization: `Bearer ${jetonCourant}`, 'content-type': 'application/json' },
		body: JSON.stringify({ valueInputOption: 'RAW', data })
	});
	if (!ecriture.ok) throw new Error(`Écriture dans la feuille ${onglet} impossible (${ecriture.status})`);
	cache.delete(nom);
	return data.length;
}
