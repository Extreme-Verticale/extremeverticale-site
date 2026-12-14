// Accès à Google Sheets par l'API REST, avec un compte de service Google.
// Les identifiants viennent des variables d'environnement (réglages Vercel), jamais du code.
import { createSign } from 'node:crypto';
import * as env from '$app/env/private';

export type Ligne = Record<string, string>;

/** Les feuilles utilisées par le site. Chacune peut vivre dans son propre classeur. */
export const FEUILLES = {
	sorties: { onglet: 'Sorties', variable: 'SHEET_ID_SORTIES' },
	actualites: { onglet: 'Actualites', variable: 'SHEET_ID_ACTUALITES' },
	horaires: { onglet: 'Horaires', variable: 'SHEET_ID_HORAIRES' },
	tarifs: { onglet: 'Tarifs', variable: 'SHEET_ID_TARIFS' },
	formulaire: { onglet: 'Formulaire', variable: 'SHEET_ID_FORMULAIRE' }
} as const;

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

/** Lit une feuille et renvoie une liste d'objets, la première ligne servant d'en-têtes. */
export async function lireFeuille(nom: NomFeuille): Promise<Ligne[]> {
	const enCache = cache.get(nom);
	if (enCache && enCache.expire > Date.now()) return enCache.lignes;

	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) return [];

	const plage = encodeURIComponent(`${FEUILLES[nom].onglet}!A:Z`);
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
	const id = classeur(nom);
	if (!sheetsConfigure(nom) || !id) throw new Error('Google Sheets n’est pas configuré');

	const plage = encodeURIComponent(`${FEUILLES[nom].onglet}!A:Z`);
	const reponse = await fetch(
		`${API}/${id}/values/${plage}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
		{
			method: 'POST',
			headers: {
				authorization: `Bearer ${await jetonAcces()}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify({ values: [valeurs] })
		}
	);
	if (!reponse.ok) throw new Error(`Écriture dans la feuille ${FEUILLES[nom].onglet} impossible (${reponse.status})`);
}
