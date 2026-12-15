// Optimise les photos du site : plusieurs largeurs × AVIF / WebP / JPEG dans static/media,
// et la liste des tailles produites dans src/lib/media.json (lue par la page pour le srcset).
//
// Usage : npm run photos -- <dossier-des-originaux>
// Le nom de fichier de l'original (sans extension) devient le nom de la photo :
//   escalade-salle.jpg → /media/escalade-salle-800.avif, …-800.webp, …-800.jpg
//
// Les métadonnées (GPS, appareil, date) sont supprimées ; l'orientation du téléphone est appliquée.

import { readdir, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const LARGEURS = [400, 800, 1200, 1600, 2400];
const SORTIE = 'static/media';
const MANIFESTE = 'src/lib/media.json';

const source = process.argv[2];
if (!source) {
	console.error('Indiquez le dossier des photos originales : npm run photos -- <dossier>');
	process.exit(1);
}

await mkdir(SORTIE, { recursive: true });
let manifeste = {};
try {
	manifeste = JSON.parse(await readFile(MANIFESTE, 'utf8'));
} catch {
	// premier lancement
}

const fichiers = (await readdir(source)).filter((f) => /\.(jpe?g|png|webp|heic|tiff?)$/i.test(f));
for (const fichier of fichiers) {
	const nom = parse(fichier).name.toLowerCase();
	// rotate() sans argument applique l'orientation EXIF, puis sharp n'écrit aucune métadonnée.
	const base = sharp(join(source, fichier)).rotate();
	const { width, height } = await base
		.clone()
		.toBuffer({ resolveWithObject: true })
		.then((r) => r.info);

	// Jamais d'agrandissement : on s'arrête à la largeur de l'original.
	const plusGrande = Math.min(width, LARGEURS.at(-1));
	// Une taille standard trop proche de l'original (moins de 10 % d'écart) ferait doublon.
	const largeurs = [...LARGEURS.filter((l) => l < plusGrande * 0.9), plusGrande];

	for (const l of largeurs) {
		const redim = base.clone().resize({ width: l });
		await Promise.all([
			redim.clone().avif({ quality: 50, effort: 6 }).toFile(join(SORTIE, `${nom}-${l}.avif`)),
			redim.clone().webp({ quality: 72, effort: 6 }).toFile(join(SORTIE, `${nom}-${l}.webp`)),
			redim
				.clone()
				// Le JPEG n'a pas de transparence : fond blanc plutôt que noir.
				.flatten({ background: '#ffffff' })
				.jpeg({ quality: 76, mozjpeg: true, progressive: true })
				.toFile(join(SORTIE, `${nom}-${l}.jpg`))
		]);
	}
	// Empreinte de l'original : ajoutée aux adresses (?v=…), elle change quand la photo change,
	// ce qui permet aux navigateurs de garder les images en cache très longtemps.
	const v = createHash('sha1').update(await readFile(join(source, fichier))).digest('hex').slice(0, 8);
	manifeste[nom] = { largeurs, largeur: width, hauteur: height, v };
	console.log(`${nom} : ${width}×${height} → ${largeurs.join(', ')} px`);
}

await writeFile(MANIFESTE, JSON.stringify(manifeste, null, '\t') + '\n');
