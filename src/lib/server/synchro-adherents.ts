// Met à jour « Adherents » d'après le fichier des inscriptions. Ajoute et corrige, ne supprime jamais ;
// ne touche ni aux colonnes remplies par les membres, ni aux colonnes « Encadrant … ».
import * as env from '$app/env/private';
import { ajouterLignesNommees, lireFeuille, modifierCellules, sheetsConfigure } from './sheets.ts';
import { planifier } from './synchro-plan.ts';

export const synchroConfiguree = () => Boolean(env.SHEET_ID_INSCRIPTIONS) && sheetsConfigure('adherents');

/** Renvoie uniquement des nombres, jamais de données personnelles. */
export async function synchroniserAdherents({ simulation = false } = {}) {
	const frais = { frais: true };
	const [inscriptions, licences, adherents] = await Promise.all([
		lireFeuille('inscriptions', frais),
		lireFeuille('licences', frais),
		lireFeuille('adherents', frais)
	]);
	const { ajouts, corrections, ...aVerifier } = planifier(inscriptions, licences, adherents);
	if (!simulation) {
		for (const c of corrections) {
			await modifierCellules('adherents', (l) => (l.licence ?? '').replace(/\s+/g, '').toUpperCase() === c.licence, c.valeurs);
		}
		if (ajouts.length) await ajouterLignesNommees('adherents', ajouts);
	}
	return { simulation, ajouts: ajouts.length, corrections: corrections.length, ...aVerifier };
}
