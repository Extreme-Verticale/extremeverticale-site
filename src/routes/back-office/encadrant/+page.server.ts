import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Espace encadrant : réservé aux membres dont la colonne « Encadrant Soirée », « Encadrant Escalade »
// ou « Encadrant Canyon » vaut « oui » dans l'onglet Adherents. Les autres reviennent à leur espace.
export const load: PageServerLoad = async ({ locals }) => {
	const membre = locals.membre;
	if (!membre) redirect(303, '/connexion');
	if (!membre.encadrantSoiree && !membre.encadrantEscalade && !membre.encadrantCanyon) redirect(303, '/back-office');
	return {};
};
