import { fail } from '@sveltejs/kit';
import { chargerActualites, chargerHoraires, chargerTarifs } from '#lib/server/donnees.ts';
import { ajouterLigne, sheetsConfigure } from '#lib/server/sheets.ts';
import { courrielConfigure, envoyerMessage } from '#lib/server/courriel.ts';
import type { Actions, PageServerLoad } from './$types';

const SUJETS = ['Contact', 'Pré-inscription', 'Séance d’essai', 'Autre'] as const;

export const load: PageServerLoad = async ({ setHeaders }) => {
	const [actualites, horaires, tarifs] = await Promise.all([
		chargerActualites(),
		chargerHoraires(),
		chargerTarifs()
	]);

	// Le CDN de Vercel garde la page 30 s, puis la sert encore (jusqu'à 1 jour) pendant qu'il la
	// recalcule en arrière-plan : aucun visiteur n'attend Google Sheets, et une modification du
	// Sheet apparaît au plus tard à la 2e visite après 30 s.
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400' });

	return {
		actualites,
		...horaires,
		tarifsDepuisSheets: tarifs.depuisSheets,
		tarifs: tarifs.tarifs,
		lienAdhesion: tarifs.lienAdhesion,
		formulaireActif: sheetsConfigure('formulaire') || courrielConfigure(),
		sujets: [...SUJETS]
	};
};

const limite = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max);

export const actions: Actions = {
	contact: async ({ request }) => {
		const donnees = await request.formData();

		// Champ piège invisible : seuls les robots le remplissent.
		if (limite(donnees.get('site_web'), 200)) return { envoye: true };

		const valeurs = {
			nom: limite(donnees.get('nom'), 120),
			email: limite(donnees.get('email'), 200),
			telephone: limite(donnees.get('telephone'), 40),
			sujet: limite(donnees.get('sujet'), 40),
			message: limite(donnees.get('message'), 3000)
		};

		const erreurs: Record<string, string> = {};
		if (!valeurs.nom) erreurs.nom = 'Indiquez votre nom.';
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeurs.email)) erreurs.email = 'Adresse e-mail invalide.';
		if (!(SUJETS as readonly string[]).includes(valeurs.sujet)) erreurs.sujet = 'Choisissez un sujet.';
		if (valeurs.message.length < 5) erreurs.message = 'Écrivez quelques mots.';
		if (Object.keys(erreurs).length) return fail(400, { valeurs, erreurs });

		const viaSheet = sheetsConfigure('formulaire');
		const viaCourriel = courrielConfigure();
		if (!viaSheet && !viaCourriel) {
			return fail(503, { valeurs, erreurs: { general: 'Le formulaire n’est pas encore disponible.' } });
		}

		const date = new Intl.DateTimeFormat('fr-FR', {
			dateStyle: 'short',
			timeStyle: 'short',
			timeZone: 'Indian/Reunion'
		}).format(new Date());

		// Le message est envoyé par e-mail au club ET archivé dans la feuille « Formulaire ».
		// Il suffit qu'une des deux voies réussisse pour qu'il ne soit pas perdu.
		const [courriel, feuille] = await Promise.allSettled([
			viaCourriel ? envoyerMessage({ ...valeurs, date }) : Promise.reject(new Error('e-mail non configuré')),
			viaSheet
				? ajouterLigne('formulaire', [
						date,
						valeurs.nom,
						valeurs.email,
						valeurs.telephone,
						valeurs.sujet,
						valeurs.message
					])
				: Promise.reject(new Error('feuille non configurée'))
		]);
		if (viaCourriel && courriel.status === 'rejected') console.error('Envoi de l’e-mail échoué :', courriel.reason);
		if (viaSheet && feuille.status === 'rejected') console.error('Écriture dans la feuille échouée :', feuille.reason);

		if (courriel.status === 'rejected' && feuille.status === 'rejected') {
			return fail(500, {
				valeurs,
				erreurs: { general: 'L’envoi a échoué. Réessayez plus tard ou écrivez-nous par e-mail.' }
			});
		}

		return { envoye: true };
	}
};
