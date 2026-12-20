import { fail, redirect } from '@sveltejs/kit';
import {
	COOKIE_SESSION,
	DUREE_SESSION_S,
	creerSession,
	effacerEchecs,
	espaceMembresConfigure,
	estBloque,
	noterEchec,
	verifierIdentifiants
} from '#lib/server/membres.ts';
import type { Actions, PageServerLoad } from './$types';

// Connexion à l'espace membres : adresse e-mail + numéro de licence FFME,
// vérifiés dans l'onglet « Adherents » du classeur.
// Le numéro de licence n'est jamais renvoyé à la page ni enregistré.

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	if (locals.membre) redirect(303, '/back-office');
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
	return {};
};

const MESSAGE_ECHEC = 'Adresse e-mail ou numéro de licence incorrect.';

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress, url }) => {
		const donnees = await request.formData();
		const email = String(donnees.get('email') ?? '').trim().toLowerCase().slice(0, 200);
		const licence = String(donnees.get('licence') ?? '').replace(/\s+/g, '').slice(0, 30);

		const erreurs: Record<string, string> = {};
		if (!email) erreurs.email = 'Indiquez votre adresse e-mail.';
		else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erreurs.email = 'Adresse e-mail invalide.';
		if (!licence) erreurs.licence = 'Indiquez votre numéro de licence FFME.';
		if (Object.keys(erreurs).length) return fail(400, { email, erreurs });

		if (!espaceMembresConfigure()) {
			return fail(503, {
				email,
				erreurs: { general: 'L’espace membres n’est pas encore ouvert. Réessayez plus tard.' }
			});
		}

		const ip = (() => {
			try {
				return getClientAddress();
			} catch {
				return 'inconnue';
			}
		})();
		const cles = [`email:${email}`, `ip:${ip}`];
		if (estBloque(...cles)) {
			return fail(429, {
				email,
				erreurs: { general: 'Trop d’essais. Patientez 15 minutes avant de réessayer.' }
			});
		}

		let membre;
		try {
			membre = await verifierIdentifiants(email, licence);
		} catch (erreur) {
			console.error('Connexion : lecture des adhérents impossible :', erreur);
			return fail(503, {
				email,
				erreurs: { general: 'Connexion momentanément impossible. Réessayez dans quelques minutes.' }
			});
		}

		if (!membre) {
			noterEchec(...cles);
			console.warn(`Connexion refusée pour ${email} (IP ${ip})`);
			return fail(401, { email, erreurs: { general: MESSAGE_ECHEC } });
		}

		effacerEchecs(...cles);
		console.info(`Connexion réussie : ${email}`);
		cookies.set(COOKIE_SESSION, creerSession(membre.email), {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			// En HTTPS (site en ligne) seulement : Safari refuse les cookies « secure » sur http://localhost.
			secure: url.protocol === 'https:',
			maxAge: DUREE_SESSION_S
		});
		redirect(303, '/back-office');
	}
};
