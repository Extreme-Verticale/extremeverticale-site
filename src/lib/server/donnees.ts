// Transforme les lignes des feuilles Google en données prêtes à afficher.
// Si une feuille n'est pas configurée ou ne répond pas, le site garde le contenu de secours de contenu.ts.
import { salle as salleSecours, tarifsSecours } from '#lib/contenu.ts';
import { lireFeuille, sheetsConfigure, type Ligne, type NomFeuille } from './sheets.ts';

export type Sortie = {
	date: string; // AAAA-MM-JJ
	dateTexte: string;
	heure: string;
	activite: string;
	lieu: string;
	niveau: string;
	places: string;
	encadrant: string;
	description: string;
	lien: string;
};
export type Actualite = { date: string; dateTexte: string; titre: string; texte: string; lien: string; photo: string };
export type Horaire = { jour: string; heures: string; note?: string };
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

export async function chargerSorties(): Promise<Sortie[] | null> {
	const lignes = await lireOuSecours('sorties');
	if (!lignes) return null;
	const jour = aujourdhui();
	return lignes
		.map((l) => {
			const date = lireDate(l.date ?? '');
			return {
				date,
				dateTexte: dateLisible(date),
				heure: l.heure ?? '',
				activite: l.activite ?? '',
				lieu: l.lieu ?? '',
				niveau: l.niveau ?? '',
				places: l.places ?? '',
				encadrant: l.encadrant ?? '',
				description: l.description ?? '',
				lien: lienSur(l.lien ?? '')
			};
		})
		.filter((s) => s.date && s.date >= jour && (s.lieu || s.activite))
		.sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure))
		.slice(0, 12);
}

export async function chargerActualites(): Promise<Actualite[] | null> {
	const lignes = await lireOuSecours('actualites');
	if (!lignes) return null;
	const jour = aujourdhui();
	return lignes
		// Seules les lignes dont la colonne « Publié » vaut « oui » sont affichées (vide ou « non » : masquée).
		.filter((l) => l.titre && /^oui$/i.test((l.publie ?? '').trim()))
		.map((l) => {
			const date = lireDate(l.date ?? '');
			return {
				date,
				dateTexte: dateLisible(date, true),
				titre: l.titre,
				texte: l.texte ?? '',
				lien: lienSur(l.lien ?? ''),
				photo: lienPhoto(l.photo ?? '')
			};
		})
		// Actualités passées masquées ; la plus proche en haut, la plus lointaine en bas, celles sans date à la fin.
		.filter((a) => !a.date || a.date >= jour)
		.sort((a, b) => (!a.date ? 1 : 0) - (!b.date ? 1 : 0) || a.date.localeCompare(b.date))
		.slice(0, 6);
}

export async function chargerHoraires(): Promise<{ horaires: Horaire[]; depuisSheets: boolean }> {
	const lignes = await lireOuSecours('horaires');
	const horaires = (lignes ?? [])
		.filter((l) => l.jour)
		.map((l) => ({
			jour: l.jour,
			heures: [l.debut, l.fin].filter(Boolean).join(' – '),
			note: l.remarque || undefined
		}));
	return horaires.length
		? { horaires, depuisSheets: true }
		: { horaires: salleSecours.horaires, depuisSheets: false };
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
