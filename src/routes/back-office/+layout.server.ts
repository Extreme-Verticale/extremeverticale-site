import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

// Toutes les pages du back office sont réservées aux membres connectés (e-mail + licence vérifiés).
export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
	if (!locals.membre) redirect(303, '/connexion');
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
	return { membre: locals.membre };
};
