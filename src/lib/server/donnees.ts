// Transforme les lignes des feuilles Google en données prêtes à afficher.
// Si une feuille n'est pas configurée ou ne répond pas, le site garde le contenu de secours de contenu.ts.
import { tarifsSecours } from '#lib/contenu.ts';
import { modifierCellules, ajouterLigneNommee, lireFeuille, numeroterColonne, sheetsConfigure, type Ligne, type NomFeuille } from './sheets.ts';

export type Sortie = {
	cle: string; // colonne « Clé » (S-001…), reprise dans « Log Événements »
	date: string; // AAAA-MM-JJ
	dateTexte: string;
	nom: string; // colonne « Nom de la sortie »
	activite: string;
	lieu: string;
	niveau: string;
	places: string; // colonne « Places max »
	autoLimite: boolean; // colonne « Auto limite inscription » = « oui » : inscriptions fermées une fois « Places max » atteint
	dateLimite: string; // colonne « Date limite inscription » (AAAA-MM-JJ) : dernier jour pour s'inscrire ; vide : pas de limite
	dateLimiteTexte: string;
	inscriptionsCloses: boolean; // date limite passée (depuis minuit, heure de La Réunion)
	reserveEncadrants: boolean; // colonne « Visible encadrants uniquement » = « oui »
	encadrant: string;
	commentaire: string; // colonne « Commentaire pour membres uniquement » (jamais sur la page publique)
};
export type Actualite = {
	date: string;
	dateTexte: string;
	titre: string;
	texte: string;
	evenement: boolean; // colonne « Nécessite inscription ? » = « oui » et date limite non passée : bouton « Je m’inscris »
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

/** Événements à venir avec inscription ; ceux réservés aux encadrants seulement si `encadrant`. */
export async function chargerSorties(encadrant: boolean): Promise<Sortie[] | null> {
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
	return evenementsAvecInscription(lignes)
		.filter((s) => s.date >= jour && (encadrant || !s.reserveEncadrants))
		.slice(0, 12);
}

/** Une ligne de l'onglet « Evenements » mise en forme. */
function versSortie(l: Ligne): Sortie {
	const date = lireDate(l.date ?? '');
	const nom = (l.nom ?? l.nom_de_la_sortie ?? '').trim();
	const dateLimite = lireDate(l.date_limite_inscription ?? '');
	return {
		cle: (l.cle ?? '').trim() || cleSortie(date, nom || (l.lieu ?? ''), l.lieu ?? ''),
		date,
		dateTexte: dateLisible(date),
		nom,
		activite: l.activite ?? '',
		lieu: l.lieu ?? '',
		niveau: l.niveau ?? '',
		places: (l.places_max ?? l.places ?? '').trim(),
		autoLimite: /^oui$/i.test((l.auto_limite_inscription ?? '').trim()),
		dateLimite,
		dateLimiteTexte: dateLisible(dateLimite),
		inscriptionsCloses: limitePassee(l),
		reserveEncadrants: estReserve(l),
		encadrant: (l.encadrants ?? l.encadrant ?? '').trim(), // colonne « Encadrants » : un ou plusieurs noms, séparés par des virgules
		commentaire: (l.commentaire_pour_membres_uniquement ?? l.commentaire_de_l_encadrant ?? '').trim()
	};
}

/** « Date limite inscription » dépassée : on peut s'inscrire jusqu'à ce jour inclus, puis plus à partir de minuit. */
function limitePassee(l: Ligne): boolean {
	const limite = lireDate(l.date_limite_inscription ?? '');
	return !!limite && aujourdhui() > limite;
}

/** Colonne « Affiche public » = « oui » : l'événement apparaît sur la page d'accueil. */
function estPublic(l: Ligne): boolean {
	return /^oui$/i.test((l.affiche_public ?? '').trim());
}

/** Colonne « Visible encadrants uniquement » = « oui » : invisible pour les simples membres et le public. */
function estReserve(l: Ligne): boolean {
	return /^oui$/i.test((l.visible_encadrants_uniquement ?? '').trim());
}

/** Colonne « Archivé » = « oui » : l'événement n'apparaît plus nulle part sur le site. */
function estArchive(l: Ligne): boolean {
	return /^oui$/i.test((l.archive ?? '').trim());
}

/** Événements datés dont « Nécessite inscription ? » vaut « oui », du plus proche au plus lointain. */
const evenementsAvecInscription = (lignes: Ligne[]): Sortie[] =>
	evenementsDates(lignes.filter((l) => /^oui$/i.test((l.necessite_inscription ?? '').trim())));

/** Événements datés et non archivés, avec ou sans inscription, du plus proche au plus lointain. */
function evenementsDates(lignes: Ligne[]): Sortie[] {
	return lignes
		.filter((l) => !estArchive(l))
		.map(versSortie)
		.filter((s) => s.date && (s.nom || s.lieu || s.activite))
		.sort((a, b) => a.date.localeCompare(b.date) || a.nom.localeCompare(b.nom));
}

/**
 * Gestion du matériel : événements avec ou sans inscription, des 14 derniers jours et à venir
 * (pour sortir le matériel le jour même ou le noter quelques jours après). Lecture sans cache.
 */
export async function chargerEvenementsEncadrant(): Promise<Sortie[]> {
	let lignes = await lireFeuille('sorties', { frais: true });
	if (lignes.some((l) => !(l.cle ?? '').trim()) && (await numeroterColonne('sorties', 'cle', 'S-'))) {
		lignes = await lireFeuille('sorties', { frais: true });
	}
	const depuis = new Date(Date.now() - 14 * 86400000).toLocaleDateString('sv-SE', { timeZone: FUSEAU });
	return evenementsDates(lignes).filter((s) => s.date >= depuis);
}

/** Gestion du matériel : un événement avec ou sans inscription, quelle que soit sa date (sortie de matériel encore en cours). */
export async function chargerEvenementEncadrant(cle: string): Promise<Sortie | null> {
	if (!cle) return null;
	const lignes = await lireFeuille('sorties', { frais: true });
	return evenementsDates(lignes).find((s) => s.cle === cle) ?? null;
}

/**
 * « Mon espace encadrant » : tous les événements non archivés de l'onglet « Evenements » (avec ou sans inscription),
 * des 14 derniers jours et à venir, du plus proche au plus lointain. Lecture sans cache.
 */
export async function chargerTousEvenements(): Promise<(Sortie & { inscription: boolean })[]> {
	let lignes = await lireFeuille('sorties', { frais: true });
	if (lignes.some((l) => !(l.cle ?? '').trim()) && (await numeroterColonne('sorties', 'cle', 'S-'))) {
		lignes = await lireFeuille('sorties', { frais: true });
	}
	const depuis = new Date(Date.now() - 14 * 86400000).toLocaleDateString('sv-SE', { timeZone: FUSEAU });
	return lignes
		.filter((l) => !estArchive(l))
		.map((l) => ({ ...versSortie(l), inscription: /^oui$/i.test((l.necessite_inscription ?? '').trim()) }))
		.filter((s) => s.date && s.date >= depuis && (s.nom || s.lieu || s.activite))
		.sort((a, b) => a.date.localeCompare(b.date) || a.nom.localeCompare(b.nom));
}

/** Espace encadrant : événements archivés (colonne « Archivé » = « oui »), toutes dates, le plus récent en haut. */
export async function chargerEvenementsArchives(): Promise<(Sortie & { inscription: boolean })[]> {
	const lignes = await lireFeuille('sorties', { frais: true });
	return lignes
		.filter((l) => estArchive(l))
		.map((l) => ({ ...versSortie(l), inscription: /^oui$/i.test((l.necessite_inscription ?? '').trim()) }))
		.filter((s) => s.nom || s.lieu || s.activite)
		.sort((a, b) => (!a.date ? 1 : 0) - (!b.date ? 1 : 0) || b.date.localeCompare(a.date) || a.nom.localeCompare(b.nom));
}

export const ACTIVITES = ['Escalade', 'Canyon', 'Soirée', 'Autre'] as const;
export type NouvelEvenement = {
	date: string; // AAAA-MM-JJ
	nom: string;
	activite: string;
	lieu: string;
	niveau: string;
	places: string;
	encadrant: string;
	commentaire: string;
	commentairePublic: string;
	autoLimite: boolean;
	dateLimite: string; // AAAA-MM-JJ ou vide
	inscription: boolean;
	affichePublic: boolean; // colonne « Affiche public » : visible dans « Actualités » sur la page d'accueil
	reserveEncadrants: boolean; // colonne « Visible encadrants uniquement »
};

/**
 * Ajoute un événement dans l'onglet « Evenements » (valeurs écrites telles quelles, sans formule),
 * puis lui attribue sa clé (S-001…). Renvoie la clé attribuée, ou '' si elle n'a pas pu être lue.
 */
export async function creerEvenement(e: NouvelEvenement): Promise<string> {
	const [a, m, j] = e.date.split('-');
	await ajouterLigneNommee('sorties', {
		date: `${j}/${m}/${a}`,
		nom: e.nom,
		necessite_inscription: e.inscription ? 'Oui' : '',
		activite: e.activite,
		lieu: e.lieu,
		niveau: e.niveau,
		places_max: e.places,
		encadrants: e.encadrant,
		commentaire_pour_membres_uniquement: e.commentaire,
		commentaire_public: e.commentairePublic,
		auto_limite_inscription: e.autoLimite ? 'oui' : '',
		date_limite_inscription: e.dateLimite.split('-').reverse().join('/'),
		affiche_public: e.affichePublic ? 'oui' : '',
		visible_encadrants_uniquement: e.reserveEncadrants ? 'oui' : ''
	});
	await numeroterColonne('sorties', 'cle', 'S-');
	const lignes = await lireFeuille('sorties', { frais: true });
	const ligne = lignes.findLast((l) => (l.nom ?? '') === e.nom && lireDate(l.date ?? '') === e.date);
	return (ligne?.cle ?? '').trim();
}

/** Un événement de l'onglet « Evenements » par sa clé (archivé ou non, toutes dates). Lecture sans cache. */
export async function chargerEvenement(
	cle: string
): Promise<(Sortie & { inscription: boolean; archive: boolean; affichePublic: boolean; commentairePublic: string }) | null> {
	const ligne = (await lireFeuille('sorties', { frais: true })).find((l) => (l.cle ?? '').trim() === cle);
	if (!ligne) return null;
	return {
		...versSortie(ligne),
		inscription: /^oui$/i.test((ligne.necessite_inscription ?? '').trim()),
		archive: estArchive(ligne),
		affichePublic: estPublic(ligne),
		commentairePublic: (ligne.commentaire_public ?? '').trim()
	};
}

/** Modifie les colonnes d'un événement existant (sa clé ne change pas : les inscriptions restent liées). */
export async function modifierEvenement(cle: string, e: NouvelEvenement): Promise<void> {
	const [a, m, j] = e.date.split('-');
	await modifierCellules('sorties', (l) => (l.cle ?? '').trim() === cle, {
		date: `${j}/${m}/${a}`,
		nom: e.nom,
		necessite_inscription: e.inscription ? 'Oui' : '',
		activite: e.activite,
		lieu: e.lieu,
		niveau: e.niveau,
		places_max: e.places,
		encadrants: e.encadrant,
		commentaire_pour_membres_uniquement: e.commentaire,
		commentaire_public: e.commentairePublic,
		auto_limite_inscription: e.autoLimite ? 'oui' : '',
		date_limite_inscription: e.dateLimite.split('-').reverse().join('/'),
		affiche_public: e.affichePublic ? 'oui' : '',
		visible_encadrants_uniquement: e.reserveEncadrants ? 'oui' : ''
	});
}

/** Colonne « Archivé » d'un événement : « oui » (archivé) ou vide. */
export async function archiverEvenement(cle: string, archive: boolean): Promise<void> {
	await modifierCellules('sorties', (l) => (l.cle ?? '').trim() === cle, { archive: archive ? 'oui' : '' });
}

/**
 * Section « Actualités » de la page d'accueil : générée depuis l'onglet « Evenements ».
 * Seuls les événements à venir marqués « oui » dans « Affiche public » sont affichés ; ceux dont
 * « Nécessite inscription ? » vaut « oui » ont un bouton « Je m’inscris ».
 */
export async function chargerActualites(): Promise<Actualite[] | null> {
	const lignes = await lireOuSecours('sorties');
	if (!lignes) return null;
	const jour = aujourdhui();
	return lignes
		.filter((l) => !estArchive(l) && estPublic(l) && !estReserve(l))
		.map((l) => {
			const date = lireDate(l.date ?? '');
			const nom = (l.nom ?? l.nom_de_la_sortie ?? '').trim();
			const lieu = (l.lieu ?? '').trim();
			// Détails sur une ligne (activité · lieu · niveau), puis le « Commentaire public ».
			// Le « Commentaire pour membres uniquement » n'est jamais affiché sur la page publique.
			const details = [l.activite, nom ? lieu : '', l.niveau].map((x) => (x ?? '').trim()).filter(Boolean).join(' · ');
			return {
				date,
				dateTexte: dateLisible(date, true),
				titre: nom || lieu,
				texte: [details, (l.commentaire_public ?? '').trim()].filter(Boolean).join('\n'),
				evenement: /^oui$/i.test((l.necessite_inscription ?? '').trim()) && !limitePassee(l)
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

/** Sortie complète : « Auto limite inscription » = « oui » et le nombre d'inscrits a atteint « Places max ». */
export function estComplet(s: Pick<Sortie, 'autoLimite' | 'places'>, inscrits: number): boolean {
	const max = Number.parseInt(s.places, 10);
	return s.autoLimite && Number.isFinite(max) && max > 0 && inscrits >= max;
}
