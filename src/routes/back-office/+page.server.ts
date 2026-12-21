import { redirect } from '@sveltejs/kit';
import { COOKIE_SESSION, materielDuMembre } from '#lib/server/membres.ts';
import { chargerSorties } from '#lib/server/donnees.ts';
import { assignationsDuMembre } from '#lib/server/materiel.ts';
import { empruntsEnCours, inscriptionsDetaillees, participantsParSortie } from '#lib/server/inscriptions.ts';
import type { Actions, PageServerLoad } from './$types';

// Page principale du back office : sorties à venir et emprunt de matériel.
// L'accès est contrôlé par +layout.server.ts ; on revérifie ici par prudence.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
	// Sorties à venir (onglet « Evenements ») : null si la feuille ne répond pas.
	const sorties = await chargerSorties().catch((erreur) => {
		console.error('Back office : lecture de « Evenements » impossible', erreur);
		return null;
	});
	// Sorties auxquelles le membre est déjà inscrit (ses lignes de « Log Événements »),
	// avec le matériel demandé à l'inscription.
	const materielInscrit = await inscriptionsDetaillees(locals.membre.email).catch((erreur) => {
		console.error('Back office : lecture de « Log Événements » impossible', erreur);
		return {} as Awaited<ReturnType<typeof inscriptionsDetaillees>>;
	});
	// Matériel de l'onglet « Adherents » : sert seulement à préremplir le formulaire d'inscription.
	const materiel = await materielDuMembre(locals.membre.email).catch((erreur) => {
		console.error('Back office : lecture du matériel impossible', erreur);
		return undefined;
	});
	// Matériel confié et pas encore rendu : colonnes « Confié » / « Rendu » de « Log Événements »,
	// et matériel assigné dans « Matériel sorti » (encore dehors).
	const emprunts = await Promise.all([
		empruntsEnCours(locals.membre.email),
		assignationsDuMembre(locals.membre.email).catch((erreur) => {
			console.error('Back office : lecture du matériel assigné impossible', erreur);
			return [];
		})
	])
		.then(([a, b]) => [...a, ...b])
		.catch((erreur) => {
			console.error('Back office : lecture des emprunts impossible', erreur);
			return null;
		});
	// Participants de chaque sortie (« Prénom N. » seulement), affichés sur les cartes.
	const participants = await participantsParSortie().catch((erreur) => {
		console.error('Back office : lecture des participants impossible', erreur);
		return {} as Record<string, string[]>;
	});
	return {
		materiel,
		emprunts,
		participants,
		sorties: sorties ?? null,
		inscriptions: Object.keys(materielInscrit),
		materielInscrit
	};
};

export const actions: Actions = {
	deconnexion: async ({ cookies }) => {
		cookies.delete(COOKIE_SESSION, { path: '/' });
		redirect(303, '/');
	}
};
