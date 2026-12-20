// Transforme les lignes des feuilles Google en données prêtes à afficher.
// Si une feuille n'est pas configurée ou ne répond pas, le site garde le contenu de secours de contenu.ts.
import { tarifsSecours } from '#lib/contenu.ts';
import { lireFeuille, numeroterColonne, sheetsConfigure, type Ligne, type NomFeuille } from './sheets.ts';

export type Sortie = {
	cle: string; // colonne « Clé » (S-001…), reprise dans « Log Événements »
	date: string; // AAAA-MM-JJ
	dateTexte: string;
	nom: string; // colonne « Nom de la sortie »
	activite: string;
	lieu: string;
	niveau: string;
	places: string;
	encadrant: string;
	commentaire: string; // colonne « Commentaire de l’encadrant »
};
export type Actualite = {
	date: string;
	dateTexte: string;
	titre: string;
	texte: string;
	evenement: boolean; // colonne « Nécessite inscription ? » = « oui » : bouton « Je m’inscris »
};
export type Tarif = { libelle: string; montant: string; detail: string; lien?: string; periode?: string };

const FUSEAU = 'Indian/Reunion';

/** Accepte « 20/12/2026 », « 20/12/26 », « 2026-12-20 » (avec ou sans heure). Renvoie AAAA-MM-JJ ou ''. */
export function lireDate(texte: string): string {
	const t = texte.trim();
	let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
	if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
	m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
	if (m) {
		const annee = m[3].length === 2 ? `20${m[3]}` : m[3];
		return `${annee}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
	}
	return '';
}

function aujourdhui(): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU }).format(new Date());
}

function dateLisible(iso: string, avecAnnee = false): string {
	if (!iso) return '';
	const [a, m, j] = iso.split('-').map(Number);
	return new Intl.DateTimeFormat('fr-FR', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		...(avecAnnee ? { year: 'numeric' } : {}),
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(a, m - 1, j)));
}

const oui = (v: string) => !/^(non|no|0|false|faux)$/i.test(v.trim());
const lienSur = (v: string) => (/^https?:\/\//i.test(v) ? v : '');

/**
 * Lien de photo collé dans le Sheet → adresse d'image affichable.
 * Un lien de partage Google Drive (« Tous les utilisateurs disposant du lien ») devient une miniature ;
 * tout autre lien https est gardé tel quel.
 */
export function lienPhoto(v: string): string {
	const t = v.trim();
	const drive = t.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]+)/);
	if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w400`;
	return lienSur(t);
}

async function lireOuSecours(nom: NomFeuille): Promise<Ligne[] | null> {
	if (!sheetsConfigure(nom)) return null;
	try {
		return await lireFeuille(nom);
	} catch (e) {
		console.error(e);
		return null;
	}
}

/** Identifiant de secours d'une sortie (date, titre et lieu), pour une ligne qui n'a pas encore de « Clé ». */
export function cleSortie(date: string, titre: string, lieu: string): string {
	const n = (t: string) => t.trim().toLowerCase();
	return [lireDate(date) || date, n(titre), n(lieu)].join('|');
}

export async function chargerSorties(): Promise<Sortie[] | null> {
	let lignes = await lireOuSecours('sorties');
	if (!lignes) return null;
	// Nouvelle sortie sans clé : le site lui en attribue une (S-001, S-002…), puis relit l'onglet.
	if (lignes.some((l) => !(l.cle ?? '').trim())) {
		try {
			if (await numeroterColonne('sorties', 'cle', 'S-')) lignes = (await lireOuSecours('sorties')) ?? lignes;
		} catch (e) {
			console.error('Sorties : attribution des clés impossible', e);
		}
	}
	const jour = aujourdhui();
	return lignes
		// Seuls les événements dont « Nécessite inscription ? » vaut « oui » vont dans l'espace membres.
		.filter((l) => /^oui$/i.test((l.necessite_inscription ?? '').trim()))
		.map((l) => {
			const date = lireDate(l.date ?? '');
			const nom = (l.nom ?? l.nom_de_la_sortie ?? '').trim();
			return {
				cle: (l.cle ?? '').trim() || cleSortie(date, nom || (l.lieu ?? ''), l.lieu ?? ''),
				date,
				dateTexte: dateLisible(date),
				nom,
				activite: l.activite ?? '',
				lieu: l.lieu ?? '',
				niveau: l.niveau ?? '',
				places: l.places ?? '',
				encadrant: l.encadrant ?? '',
				commentaire: (l.commentaire_de_l_encadrant ?? l.commentaire ?? '').trim()
			};
		})
		.filter((s) => s.date && s.date >= jour && (s.nom || s.lieu || s.activite))
		.sort((a, b) => a.date.localeCompare(b.date) || a.nom.localeCompare(b.nom))
		.slice(0, 12);
}

/**
 * Section « Actualités » de la page d'accueil : générée depuis l'onglet « Evenements ».
 * Tous les événements à venir qui ont un nom (ou un lieu) sont affichés ; ceux dont
 * « Nécessite inscription ? » vaut « oui » ont un bouton « Je m’inscris ».
 */
export async function chargerActualites(): Promise<Actualite[] | null> {
	const lignes = await lireOuSecours('sorties');
	if (!lignes) return null;
	const jour = aujourdhui();
	return lignes
		.map((l) => {
			const date = lireDate(l.date ?? '');
			const nom = (l.nom ?? l.nom_de_la_sortie ?? '').trim();
			const lieu = (l.lieu ?? '').trim();
			// Détails sur une ligne (activité · lieu · niveau), puis le commentaire de l'encadrant.
			const details = [l.activite, nom ? lieu : '', l.niveau].map((x) => (x ?? '').trim()).filter(Boolean).join(' · ');
			const commentaire = (l.commentaire_de_l_encadrant ?? l.commentaire ?? '').trim();
			return {
				date,
				dateTexte: dateLisible(date, true),
				titre: nom || lieu,
				texte: [details, commentaire].filter(Boolean).join('\n'),
				evenement: /^oui$/i.test((l.necessite_inscription ?? '').trim())
			};
		})
		// Sans titre : ignoré. Événements passés masqués ; le plus proche en haut, ceux sans date à la fin.
		.filter((a) => a.titre && (!a.date || a.date >= jour))
		.sort((a, b) => (!a.date ? 1 : 0) - (!b.date ? 1 : 0) || a.date.localeCompare(b.date))
		.slice(0, 6);
}

/** « 1er septembre 2026 », « 31 août 2027 » (texte d'origine si ce n'est pas une date reconnue). */
function dateCourte(texte: string): string {
	const iso = lireDate(texte);
	if (!iso) return texte.trim();
	const [a, m, j] = iso.split('-').map(Number);
	const mois = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(
		new Date(Date.UTC(a, m - 1, j))
	);
	return `${j === 1 ? '1er' : j} ${mois} ${a}`;
}

/** Période d'adhésion affichée sous un tarif, d'après les colonnes « Début » et « Fin ». */
function periode(debut: string, fin: string): string {
	const d = debut.trim() ? dateCourte(debut) : '';
	const f = fin.trim() ? dateCourte(fin) : '';
	if (d && f) return `Du ${d} au ${f}`;
	if (d) return `À partir du ${d}`;
	if (f) return `Jusqu’au ${f}`;
	return '';
}

/** Valeur de la première colonne dont l'en-tête contient « mot » (« Début », « Date de début »…). */
const colonne = (l: Ligne, mot: string) => Object.entries(l).find(([cle]) => cle.includes(mot))?.[1] ?? '';

export async function chargerTarifs(): Promise<{
	tarifs: Tarif[];
	depuisSheets: boolean;
	lienAdhesion: string;
}> {
	const lignes = await lireOuSecours('tarifs');
	const tarifs = (lignes ?? [])
		.filter((l) => l.libelle)
		.map((l) => ({
			libelle: l.libelle,
			montant: l.montant ?? '',
			detail: l.detail ?? '',
			lien: lienSur(l.lien ?? ''),
			periode: periode(colonne(l, 'debut'), colonne(l, 'fin'))
		}));
	// Lien d'adhésion en ligne (HelloAsso) : le premier lien renseigné dans la feuille Tarifs.
	const lienAdhesion = tarifs.find((t) => t.lien)?.lien ?? '';
	return tarifs.length
		? { tarifs, depuisSheets: true, lienAdhesion }
		: { tarifs: tarifsSecours, depuisSheets: false, lienAdhesion: '' };
}
