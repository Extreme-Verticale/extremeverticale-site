import { redirect } from '@sveltejs/kit';
import { COOKIE_SESSION, materielDuMembre } from '#lib/server/membres.ts';
import { chargerSorties } from '#lib/server/donnees.ts';
import { estEncadrant } from '#lib/server/encadrant.ts';
import { assignationsDuMembre } from '#lib/server/materiel.ts';
import { inscriptionsDetaillees, participantsParSortie } from '#lib/server/inscriptions.ts';
import type { Actions, PageServerLoad } from './$types';

// Page principale du back office : sorties à venir et emprunt de matériel.
// L'accès est contrôlé par +layout.server.ts ; on revérifie ici par prudence.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
	// Sorties à venir (onglet « Evenements ») : null si la feuille ne répond pas.
	const sorties = await chargerSorties(estEncadrant(locals.membre)).catch((erreur) => {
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
	// Matériel assigné au membre et encore dehors (onglet « Matériel sorti »).
	const emprunts = await assignationsDuMembre(locals.membre.email).catch((erreur) => {
		console.error('Back office : lecture des emprunts impossible', erreur);
		return null;
	});
	// Participants de chaque sortie (« Prénom N. » seulement), affichés sur les cartes.
	const tousParticipants = await participantsParSortie().catch((erreur) => {
		console.error('Back office : lecture des participants impossible', erreur);
		return {} as Record<string, string[]>;
	});
	// Seulement pour les événements que ce membre peut voir.
	const visibles = new Set((sorties ?? []).map((s) => s.cle));
	const participants = Object.fromEntries(Object.entries(tousParticipants).filter(([cle]) => visibles.has(cle)));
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
