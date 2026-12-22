/**
 * Cordes sans numéro : chacune peut avoir une taille. Dans « Matériel sorti », une corde de 60 m est notée
 * « Corde 60 m ×1 » ; sans taille indiquée, « Corde ×1 ».
 */
export const estCorde = (id: string) => /^cordes?\b/i.test(id);

/** « Corde », « 60 » → « Corde 60 m » ; sans taille → « Corde ». */
export const cleCorde = (base: string, taille: string) => (taille ? `${base} ${taille} m` : base);

/** « Corde 60 m » → { base: « Corde », taille: « 60 » } ; autre matériel : rien ne change. */
export function lireCorde(cle: string): { base: string; taille: string } {
	const m = estCorde(cle) ? /^(.+?) (\d{1,3}) m$/.exec(cle) : null;
	return m ? { base: m[1], taille: m[2] } : { base: cle, taille: '' };
}

/** À l'écran : « Dégaines ×2 », mais « Corde 50 m » tout court pour une seule corde. */
export const avecNombre = (piece: string, n: number) => (n === 1 && estCorde(piece) ? piece : `${piece} ×${n}`);
