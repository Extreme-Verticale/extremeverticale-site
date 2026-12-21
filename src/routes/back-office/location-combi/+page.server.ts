import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Location de combinaisons de canyon : réservée aux membres connectés.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
	return {};
};
