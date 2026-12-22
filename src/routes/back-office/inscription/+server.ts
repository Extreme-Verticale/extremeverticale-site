// Inscription du membre connecté à une sortie. Le membre vient de la session, jamais de la requête ;
// la sortie est retrouvée dans l'onglet « Evenements » à partir de sa clé (les détails envoyés sont ignorés).
import { json } from '@sveltejs/kit';
import { chargerSorties, estComplet } from '#lib/server/donnees.ts';
import { estEncadrant } from '#lib/server/encadrant.ts';
import {
	desinscrire,
	inscrire,
	modifierInscription,
	inscriptionsDetaillees,
	nombresInscrits,
	typeDeSortie,
	validerMateriel
} from '#lib/server/inscriptions.ts';
import { materielDuMembre } from '#lib/server/membres.ts';
import type { RequestHandler } from './$types';

/**
 * À l'ouverture du formulaire : état à l'instant même (lectures sans cache).
 * - déjà inscrit à la sortie → matériel demandé enregistré dans « Log Événements » ;
 * - sinon → réponses de l'onglet « Adherents » (ligne du membre connecté), pour le préremplissage.
 */
export const GET: RequestHandler = async ({ locals, url, setHeaders }) => {
	if (!locals.membre) return json({ ok: false }, { status: 401 });
	setHeaders({ 'cache-control': 'no-store' });
	const cle = url.searchParams.get('cle') ?? '';
	try {
		const inscrit = (await inscriptionsDetaillees(locals.membre.email, { frais: true }))[cle];
		if (inscrit) return json({ ok: true, inscrit: true, materiel: inscrit });
		return json({ ok: true, inscrit: false, profil: await materielDuMembre(locals.membre.email, { frais: true }) });
	} catch (erreur) {
		console.error('Formulaire d’inscription : lecture impossible', erreur);
		return json({ ok: false }, { status: 503 });
	}
};

export const POST: RequestHandler = async ({ request, locals, url }) => {
	if (!locals.membre) return json({ ok: false, message: 'Votre session a expiré. Reconnectez-vous.' }, { status: 401 });
	// Protection : la requête doit venir du site lui-même.
	if (request.headers.get('origin') !== url.origin) return json({ ok: false, message: 'Requête refusée.' }, { status: 403 });

	const { cle, materiel } = (await request.json().catch(() => ({}))) as { cle?: unknown; materiel?: unknown };
	if (typeof cle !== 'string' || !cle) return json({ ok: false, message: 'Sortie inconnue.' }, { status: 400 });

	try {
		const sortie = (await chargerSorties(estEncadrant(locals.membre)))?.find((s) => s.cle === cle);
		if (!sortie) return json({ ok: false, message: 'Cette sortie n’est plus disponible.' }, { status: 404 });

		if (Object.keys(await inscriptionsDetaillees(locals.membre.email, { frais: true })).includes(cle)) {
			return json({ ok: true, deja: true, message: 'Vous êtes déjà inscrit(e) à cette sortie.' });
		}
		if (sortie.inscriptionsCloses) {
			return json({ ok: false, message: 'La date limite d’inscription est passée.' }, { status: 409 });
		}
		if (estComplet(sortie, (await nombresInscrits())[cle] ?? 0)) {
			return json({ ok: false, complet: true, message: 'Cette sortie est complète.' }, { status: 409 });
		}
		const choix = validerMateriel(typeDeSortie(sortie.activite), materiel);
		if (!choix) return json({ ok: false, message: 'Réponse de matériel non valide.' }, { status: 400 });
		await inscrire(locals.membre, sortie, choix);
		console.info(`Inscription : ${locals.membre.email} → ${cle}`);
		return json({ ok: true, deja: false, message: 'Votre inscription est enregistrée.' });
	} catch (erreur) {
		console.error('Inscription à une sortie impossible', erreur);
		return json({ ok: false, message: 'L’inscription n’a pas pu être enregistrée. Réessayez plus tard.' }, { status: 503 });
	}
};

/** Modification du matériel demandé d'une inscription existante (même ligne de « Log Événements »). */
export const PUT: RequestHandler = async ({ request, locals, url }) => {
	if (!locals.membre) return json({ ok: false, message: 'Votre session a expiré. Reconnectez-vous.' }, { status: 401 });
	if (request.headers.get('origin') !== url.origin) return json({ ok: false, message: 'Requête refusée.' }, { status: 403 });

	const { cle, materiel } = (await request.json().catch(() => ({}))) as { cle?: unknown; materiel?: unknown };
	if (typeof cle !== 'string' || !cle) return json({ ok: false, message: 'Sortie inconnue.' }, { status: 400 });

	try {
		const sortie = (await chargerSorties(estEncadrant(locals.membre)))?.find((s) => s.cle === cle);
		if (!sortie) return json({ ok: false, message: 'Cette sortie n’est plus disponible.' }, { status: 404 });
		if (!(await inscriptionsDetaillees(locals.membre.email, { frais: true }))[cle]) {
			return json({ ok: false, message: 'Vous n’êtes pas inscrit(e) à cette sortie.' }, { status: 404 });
		}
		const choix = validerMateriel(typeDeSortie(sortie.activite), materiel);
		if (!choix) return json({ ok: false, message: 'Réponse de matériel non valide.' }, { status: 400 });
		await modifierInscription(locals.membre.email, sortie, choix);
		console.info(`Inscription modifiée : ${locals.membre.email} → ${cle}`);
		return json({ ok: true, message: 'Vos modifications sont enregistrées.' });
	} catch (erreur) {
		console.error('Modification d’une inscription impossible', erreur);
		return json({ ok: false, message: 'Les modifications n’ont pas pu être enregistrées. Réessayez plus tard.' }, { status: 503 });
	}
};

/** Désinscription : « Statut » de la ligne du membre pour cette sortie passe à « Désinscrit ». */
export const DELETE: RequestHandler = async ({ request, locals, url }) => {
	if (!locals.membre) return json({ ok: false, message: 'Votre session a expiré. Reconnectez-vous.' }, { status: 401 });
	if (request.headers.get('origin') !== url.origin) return json({ ok: false, message: 'Requête refusée.' }, { status: 403 });

	const { cle } = (await request.json().catch(() => ({}))) as { cle?: unknown };
	if (typeof cle !== 'string' || !cle) return json({ ok: false, message: 'Sortie inconnue.' }, { status: 400 });

	try {
		const sortie = (await chargerSorties(estEncadrant(locals.membre)))?.find((s) => s.cle === cle);
		if (!sortie) return json({ ok: false, message: 'Cette sortie n’est plus disponible.' }, { status: 404 });
		if (!(await inscriptionsDetaillees(locals.membre.email, { frais: true }))[cle]) {
			return json({ ok: false, message: 'Vous n’êtes pas inscrit(e) à cette sortie.' }, { status: 404 });
		}
		await desinscrire(locals.membre.email, sortie);
		console.info(`Désinscription : ${locals.membre.email} → ${cle}`);
		return json({ ok: true, message: 'Vous êtes désinscrit(e) de cette sortie.' });
	} catch (erreur) {
		console.error('Désinscription impossible', erreur);
		return json({ ok: false, message: 'La désinscription n’a pas pu être enregistrée. Réessayez plus tard.' }, { status: 503 });
	}
};
