// Synchronisation des adhérents : calcule ce qu'il faut ajouter ou corriger dans « Adherents »
// à partir du fichier des inscriptions (HelloAsso). Aucune lecture ni écriture ici : voir synchro-adherents.ts.
type Ligne = Record<string, string>;

export type Plan = {
	ajouts: Ligne[];
	corrections: { licence: string; valeurs: Ligne }[];
	/** Personnes laissées de côté, à regarder à la main (nombres seulement). */
	sansLicence: number;
	emailInvalide: number;
	emailPartage: number;
	licenceDifferente: number;
	absentsDuFichier: number;
	dejaAJour: number;
};

const simple = (v = '') =>
	v
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '');
const propre = (v = '') => v.trim().replace(/\s+/g, ' ');
const email = (v = '') => v.trim().toLowerCase();
const licence = (v = '') => v.replace(/\s+/g, '').toUpperCase();
const emailValide = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Google Sheets retire le « 0 » ou le « + » du début : on le remet. */
export function telephone(v = ''): string {
	const t = v.trim();
	if (/^\d{9}$/.test(t)) return `0${t}`;
	if (/^(33|262)\d{9}$/.test(t)) return `+${t}`;
	return t;
}

function exiger(lignes: Ligne[], colonnes: string[], onglet: string) {
	if (!lignes.length) throw new Error(`L’onglet « ${onglet} » est vide : synchronisation annulée`);
	for (const c of colonnes) {
		if (!(c in lignes[0])) throw new Error(`Colonne « ${c} » absente de « ${onglet} » : synchronisation annulée`);
	}
}

export function planifier(inscriptions: Ligne[], licences: Ligne[], adherents: Ligne[]): Plan {
	exiger(inscriptions, ['nom_adherent', 'prenom_adherent', 'adresse_email', 'telephone'], 'Feuille1');
	exiger(licences, ['nom', 'prenom', 'n_de_licence'], 'Licences saisies');

	// Licence retrouvée par la clé du fichier (« Traité Myffme »), sinon par nom + prénom.
	// Un homonyme rend le nom ambigu : il n'est alors pas utilisé.
	const parNom = new Map<string, string | null>();
	for (const l of licences) {
		const cle = simple(`${l.nom}${l.prenom}`);
		const numero = licence(l.n_de_licence);
		if (cle && numero) parNom.set(cle, parNom.has(cle) && parNom.get(cle) !== numero ? null : numero);
	}

	const plan: Plan = {
		ajouts: [], corrections: [], sansLicence: 0, emailInvalide: 0,
		emailPartage: 0, licenceDifferente: 0, absentsDuFichier: 0, dejaAJour: 0
	};

	// Une personne par licence (la dernière inscription l'emporte).
	const source = new Map<string, Ligne>();
	for (const i of inscriptions) {
		const numero = parNom.get(simple(i.traite_myffme)) ?? parNom.get(simple(`${i.nom_adherent}${i.prenom_adherent}`));
		if (!numero) {
			plan.sansLicence++;
			continue;
		}
		source.set(numero, {
			nom: propre(i.nom_adherent),
			prenom: propre(i.prenom_adherent),
			email: email(i.adresse_email),
			tel: telephone(i.telephone),
			licence: numero
		});
	}

	// L'espace membres reconnaît une personne à son e-mail : il doit être propre à chacun.
	const parEmail = new Map<string, Set<string>>();
	const noter = (e: string, numero: string) => parEmail.set(e, (parEmail.get(e) ?? new Set()).add(numero));
	for (const [numero, p] of source) noter(p.email, numero);
	for (const a of adherents) if (email(a.email)) noter(email(a.email), licence(a.licence));
	const partage = (e: string) => (parEmail.get(e)?.size ?? 0) > 1;

	const existants = new Map(adherents.filter((a) => licence(a.licence)).map((a) => [licence(a.licence), a]));
	const nomsExistants = new Set(adherents.map((a) => simple(`${a.nom}${a.prenom}`)));

	for (const [numero, p] of source) {
		const a = existants.get(numero);
		if (!a) {
			// Déjà présent sous une autre licence : à vérifier, pas de doublon.
			if (nomsExistants.has(simple(`${p.nom}${p.prenom}`))) plan.licenceDifferente++;
			else if (!emailValide(p.email)) plan.emailInvalide++;
			else if (partage(p.email)) plan.emailPartage++;
			else plan.ajouts.push(p);
			continue;
		}
		const valeurs: Ligne = {};
		if (p.nom && simple(p.nom) !== simple(a.nom)) valeurs.nom = p.nom;
		if (p.prenom && simple(p.prenom) !== simple(a.prenom)) valeurs.prenom = p.prenom;
		if (p.email !== email(a.email) && emailValide(p.email) && !partage(p.email)) valeurs.email = p.email;
		if (p.tel && !(a.tel ?? '').trim()) valeurs.tel = p.tel;
		if (Object.keys(valeurs).length) plan.corrections.push({ licence: numero, valeurs });
		else plan.dejaAJour++;
	}
	plan.absentsDuFichier = adherents.filter((a) => !source.has(licence(a.licence))).length;
	return plan;
}
