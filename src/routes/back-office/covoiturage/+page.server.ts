import { fail, redirect } from '@sveltejs/kit';
import { enregistrerChamp, erreurValeur } from '#lib/server/membres.ts';
import type { Actions, PageServerLoad } from './$types';

// Frais de covoiturage : réservé aux membres connectés (contrôle aussi fait par +layout.server.ts).
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
};

export const actions: Actions = {
	// Modification du lieu de covoiturage habituel (même champ que dans « Mes informations »).
	// L'e-mail vient de la session : un membre ne modifie que sa propre ligne de « Adherents ».
	covoiturage: async ({ request, locals }) => {
		if (!locals.membre) redirect(303, '/connexion');
		const valeur = String((await request.formData()).get('valeur') ?? '')
			.replace(/[\r\n\t]+/g, ' ')
			.replace(/\s{2,}/g, ' ')
			.trim();
		const refus = erreurValeur('covoiturage', valeur);
		if (refus) return fail(400, { valeur, erreur: refus, enregistre: false });
		try {
			await enregistrerChamp(locals.membre.email, 'covoiturage', valeur);
		} catch (erreur) {
			console.error('Covoiturage : enregistrement du lieu impossible', erreur);
			return fail(503, { valeur, erreur: 'Enregistrement impossible pour le moment. Réessayez plus tard.', enregistre: false });
		}
		return { valeur, erreur: '', enregistre: true };
	}
};
