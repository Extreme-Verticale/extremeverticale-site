/**
 * « Jean Dupont, Marie-Anne De la Tour » → « Jean D., Marie-Anne D. » : prénom et initiale du nom,
 * pour l'affichage des encadrants. Un nom d'un seul mot reste tel quel.
 */
export function abregerNoms(liste: string): string {
	return liste
		.split(',')
		.map((n) => n.trim().split(/\s+/).filter(Boolean))
		.filter((mots) => mots.length)
		.map((mots) => (mots.length > 1 ? `${mots[0]} ${mots[1].charAt(0).toUpperCase()}.` : mots[0]))
		.join(', ');
}
