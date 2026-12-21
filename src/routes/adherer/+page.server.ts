import { chargerTarifs } from '#lib/server/donnees.ts';
import type { PageServerLoad } from './$types';

// Page publique « Adhérer au club » : les étapes de l'adhésion et les boutons de paiement HelloAsso
// (liens et montants lus dans l'onglet « Tarifs »).
export const load: PageServerLoad = async ({ setHeaders }) => {
	const tarifs = await chargerTarifs();
	setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400' });
	return { tarifs: tarifs.tarifs, lienAdhesion: tarifs.lienAdhesion };
};
