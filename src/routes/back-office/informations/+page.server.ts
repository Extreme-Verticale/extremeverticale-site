import { fail, redirect } from '@sveltejs/kit';
import { enregistrerChamp, erreurValeur, estChampModifiable, materielDuMembre } from '#lib/server/membres.ts';
import type { Actions, PageServerLoad } from './$types';

// « Mes informations » : coordonnées et besoin en matériel du membre connecté.
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.membre) redirect(303, '/connexion');
	// Matériel : une panne de lecture n'empêche pas d'afficher le reste de la page.
	const materiel = await materielDuMembre(locals.membre.email).catch((erreur) => {
		console.error('Back office : lecture du matériel impossible', erreur);
		return undefined;
	});
	return { materiel };
};

export const actions: Actions = {
	// Modification d'un champ de « Mes informations ».
	// Un membre ne peut modifier que sa propre ligne : l'e-mail vient de la session, jamais du formulaire,
	// et seuls les champs prévus dans CHAMPS_MODIFIABLES sont acceptés.
	modifier: async ({ request, locals }) => {
		if (!locals.membre) redirect(303, '/connexion');

		const donnees = await request.formData();
		const champ = String(donnees.get('champ') ?? '');
		const valeur = String(donnees.get('valeur') ?? '')
			.replace(/[\r\n\t]+/g, ' ')
			.replace(/\s{2,}/g, ' ')
			.trim();

		if (!estChampModifiable(champ)) {
			return fail(400, { champ, valeur, erreur: 'Ce champ ne peut pas être modifié.', enregistre: false });
		}
		const refus = erreurValeur(champ, valeur);
		if (refus) return fail(400, { champ, valeur, erreur: refus, enregistre: false });

		try {
			await enregistrerChamp(locals.membre.email, champ, valeur);
		} catch (erreur) {
			console.error(`Back office : enregistrement du champ ${champ} impossible`, erreur);
			return fail(503, {
				champ,
				valeur,
				erreur: 'Enregistrement impossible pour le moment. Réessayez plus tard.',
				enregistre: false
			});
		}
		return { champ, valeur, erreur: '', enregistre: true };
	}
};
