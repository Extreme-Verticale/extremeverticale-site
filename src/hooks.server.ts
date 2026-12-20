import type { Handle } from '@sveltejs/kit/hooks';
import { COOKIE_SESSION, lireSession, trouverMembre } from '#lib/server/membres.ts';

// Identifie le membre connecté à partir du cookie de session (seulement si le cookie existe :
// les visiteurs du site public ne déclenchent aucune lecture du classeur).
export const handle: Handle = async ({ event, resolve }) => {
	event.locals.membre = null;
	const jeton = event.cookies.get(COOKIE_SESSION);
	if (jeton) {
		const email = lireSession(jeton);
		if (!email) {
			event.cookies.delete(COOKIE_SESSION, { path: '/' });
		} else {
			try {
				event.locals.membre = await trouverMembre(email);
				// Membre retiré de l'onglet Adherents : la session est fermée.
				if (!event.locals.membre) event.cookies.delete(COOKIE_SESSION, { path: '/' });
			} catch (erreur) {
				// Classeur momentanément illisible : on ne déconnecte pas, l'accès est simplement refusé.
				console.error('Lecture des adhérents impossible :', erreur);
			}
		}
	}
	return resolve(event);
};
