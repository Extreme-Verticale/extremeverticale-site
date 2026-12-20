import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Frais de covoiturage : réservé aux membres connectés (contrôle aussi fait par +layout.server.ts).
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
};
