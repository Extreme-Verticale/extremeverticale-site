// Textes fixes du site (présentation, charte, liens).
// Les sorties, actualités, horaires et tarifs viennent de Google Sheets (voir CONFIGURATION.md) ;
// les valeurs ci-dessous ne servent que de secours si une feuille n'est pas branchée.

export const club = {
	nom: 'Extrême Verticale',
	accroche: 'Club sportif — Escalade et canyonisme',
	federation: { nom: 'FFME', url: 'https://www.ffme.fr/' },
	email: 'extremeverticale@gmail.com',
	facebook: 'https://www.facebook.com/ExtremeVerticale/',
	youtube: 'https://www.youtube.com/@Extremeverticale',
	instagram: 'https://www.instagram.com/extreme_verticale_97410/',
	listeDiffusion: 'https://groups.google.com/g/extreme-verticale',
	formulaire: 'https://forms.gle/ebFo7d8qyov4XP9t6',
	tableauSorties:
		'https://docs.google.com/spreadsheets/d/13lcFM1pEL4sGwC1N7V3AQNG4yFQXUnJ1GOw--SKUYvk/htmlview#gid=779314838'
};

export const adhesion = {
	// « L'adhésion vous ouvre » : une rangée par discipline, trois cases par rangée.
	activites: [
		{
			discipline: 'Escalade',
			cases: [
				{
					titre: 'Formation escalade',
					texte: 'Apprendre à être autonome en escalade, en salle comme en falaise, en toute sécurité.',
					image: 'formation-escalade',
					imageAlt:
						'Formation en falaise : une grimpeuse encordée explique une manœuvre depuis la paroi à un groupe casqué réuni au pied.',
					imagePosition: '60% 55%'
				},
				{
					titre: 'Escalade en salle',
					texte: 'Trois créneaux par semaine au gymnase Gaston Richardson, à Saint-Pierre.',
					image: 'escalade-salle',
					imageAlt:
						'Un grimpeur encordé progresse sur le mur du gymnase, assuré depuis le sol ; d’autres membres du club s’équipent derrière lui.',
					imagePosition: '55% 35%'
				},
				{
					titre: 'Sorties Falaise',
					texte: 'Grimper sur les falaises de l’île avec les encadrants du club.',
					image: 'escalade-exterieur',
					imageAlt:
						'Une grimpeuse casquée, encordée sur une falaise, lève les bras en signe de victoire.',
					imagePosition: '50% 55%'
				},
				{
					titre: 'Sorties Bloc',
					texte: 'Grimper sur des blocs de rocher, sans corde, au-dessus de crash pads.',
					image: 'sortie-bloc',
					imageAlt:
						'Un grimpeur en t-shirt orange escalade un bloc de rocher au-dessus de deux crash pads, en pleine nature.',
					imagePosition: '45% 40%'
				},
				{
					// masque: true → la case est conservée mais n’est pas affichée sur le site
					masque: true,
					titre: 'Grande Voie',
					texte: 'Gravir de grandes parois en plusieurs longueurs de corde, en cordée avec le club.',
					image: 'grande-voie',
					imageAlt:
						'Selfie d’un groupe de sept grimpeurs casqués et souriants, cordes à l’épaule, entre deux parois rocheuses.',
					imagePosition: '50% 40%'
				},
				{
					titre: 'Rose Verticale',
					texte:
						'En partenariat avec ODYSSEA Réunion, Extrême Verticale propose des séances d’escalade à destination des femmes opérées d’un cancer du sein.',
					image: 'rose-verticale-logo',
					imageAlt: 'Logo Rose Verticale : un ruban rose sur lequel grimpe une silhouette encordée.',
					// Logo : affiché en entier sur fond blanc, sans recadrage.
					imageLogo: true
				}
			]
		},
		{
			discipline: 'Canyon',
			cases: [
				{
					titre: 'Formation canyon',
					texte: 'Apprendre à être autonome en canyon : manœuvres de corde, rappels et sécurité.',
					image: 'formation-canyon',
					imageAlt:
						'Un groupe du club en formation canyon : des membres installent les cordes en haut d’une paroi, d’autres attendent au pied.'
				},
				{
					titre: 'Sorties canyon',
					texte: 'Des sorties régulières dans les canyons de toute l’île de La Réunion.',
					image: 'sorties-canyon',
					imageAlt:
						'Un canyonneur casqué descend en rappel le long d’une paroi, au-dessus d’une cascade.',
					imagePosition: '50% 55%'
				},
				{
					titre: 'Entraînement canyon en salle',
					texte: 'Travailler les techniques de corde du canyon en salle, en toute sécurité.',
					image: 'entrainement-canyon-salle',
					imageAlt:
						'Une canyonneuse s’entraîne aux manœuvres de corde sur le mur du gymnase, sous le regard d’un encadrant installé en haut.',
					imagePosition: '45% 48%'
				}
			]
		}
	],
	inclus: [
		'Activités escalade et canyon',
		'Accès aux créneaux de la salle en fonction de votre niveau et aux soirées organisées',
		'Sorties régulières en extérieur',
		'Mise à disposition du matériel nécessaire aux activités, sauf les chaussons pour l’escalade et la combinaison pour le canyon (location possible pour 10 €)',
		'Licence FFME'
	],
	intro:
		'L’adhésion compte pour 1 an du 1er septembre au 31 août. Possibilité de faire une séance d’essai de septembre à novembre.',
	certificat: [
		'Certificat médical récent contenant la mention : « non contre-indication de la pratique de l’escalade et du canyonisme ».',
		'Valable 3 ans.'
	],
	reglement: 'Règlement en une seule fois par virement uniquement.',
	enfants: 'L’adhésion des enfants est réservée aux enfants des adhérents du club.',
	repartition: [
		'Assurance personnelle : forfait de base + part facultative',
		'FFME : fonctionnement de la fédération au niveau national',
		'Club : renouvellement du matériel et maintenance de la salle'
	]
};

// Tarifs de secours, affichés tant que la feuille Google « Tarifs » n'est pas branchée.
export const tarifsSecours = [
	{
		libelle: 'Tarif 2022-2023',
		montant: '210 €',
		detail: 'hors assurances complémentaires facultatives'
	},
	{
		libelle: 'Tarif de mi-année (1er février – 31 août 2023)',
		montant: '150 €',
		detail: 'hors assurances complémentaires facultatives — pas de séance d’essai'
	}
];

// Horaires de secours, affichés tant que la feuille Google « Horaires » n'est pas branchée.
export const salle = {
	adresse: ['Gymnase Gaston Richardson', 'Route Départementale 29', '97410 Saint-Pierre', 'La Réunion'],
	horaires: [
		{ jour: 'Lundi', heures: '18h30 – 21h30' },
		{ jour: 'Mardi', heures: '18h30 – 21h30', note: 'à partir d’octobre : début à 19h30' },
		{ jour: 'Jeudi', heures: '18h30 – 21h30' }
	],
	remarque: 'Salle fermée les jours fériés'
};

export const charte = {
	intro: [
		'Bienvenue à toi cher grimpeur(se), cher canyonneur(se) ! Tu as choisi notre club pour assouvir ta passion de la verticalité, te faire plaisir et te dépasser… Toute l’équipe d’Extrême Verticale t’en remercie !',
		'Ici, aucune différence entre débutants et stars du mono-doigt.',
		'Tous les pratiquants se doivent de respecter quelques règles de base…'
	],
	regles: [
		{
			titre: 'La sécu avant tout !',
			texte: [
				'Il y a des règles bien précises en canyon et en escalade qui permettent tout simplement de rester en vie.',
				'L’encadrant est ton maître Yoda.',
				'Débutant ou confirmé, ses consignes tu respecteras, en cas de doute, tu lui demanderas et attentif à ton binôme tu resteras.'
			]
		},
		{
			titre: 'Le respect et la convivialité, c’est la base !',
			texte: [
				'Quand tu arrives, te présenter à l’encadrant tu n’oublieras pas, en te rappelant son bénévolat !',
				'À la salle ou en sortie, toi et les zot’ tu respecteras et l’esprit d’équipe tu cultiveras.',
				'De la séance de quanti à la 3e mi-temps, participer tu pourras et créatif tu seras pour contribuer à la convivialité !'
			]
		},
		{
			titre: 'Merci le club pour le matos !',
			texte: [
				'Le club te prête du matériel, chance extraordinaire !',
				'Grand soin tu en prendras, à sa place tu le rangeras et bon usage tu en feras.',
				'En route vers l’autonomie, dans ton propre matos tu investiras !',
				'Lorsque tu empruntes du matériel, dans les temps impartis tu le ramèneras (pour les combis de canyon : nettoyée et séchée) ou ton droit d’emprunt pour l’année tu perdras !',
				'Le matériel cassé ou perdu, du club ou d’un autre adhérent, à tes frais tu remplaceras… et ton coup tu paieras !'
			]
		},
		{
			titre: 'La fin de séance arrive toujours trop vite…',
			texte: [
				'Dix minutes avant la fin, de grimper tu stopperas et le matériel (le tien et celui qui traîne) tu rangeras.',
				'Les séances se poursuivent parfois au resto ou autour d’un verre.',
				'Le bienvenu tu seras !'
			]
		},
		{
			titre: 'Sortie en extérieur : l’apothéose !',
			texte: [
				'Lorsqu’une sortie extérieure est programmée, t’y inscrire tu pourras et avec l’encadrant contact tu prendras.',
				'Pour que tout le monde profite de la sortie (y compris l’encadrant), ses consignes strictement tu respecteras et à préparer et transporter le matos tu contribueras.'
			]
		},
		{
			titre: 'Sauv’ nout’ planet !',
			texte: ['En falaise ou en canyon, aucun déchet tu ne laisseras ! Le covoiturage tu privilégieras.']
		},
		{
			titre: 'Club sympa recherche gentil bénévole…',
			texte: [
				'Ce club est ce que ses adhérents en font.',
				'Il n’y a pas que des encadrants, chacun peut s’y investir en y apportant ses motivations et propositions.',
				'Impliqué dans les moments importants de la vie du club tu seras (rééquipements, AG, soirées, etc.).',
				'Plutôt qu’en consommateur petit roi, en adhérent responsable tu te comporteras !'
			]
		}
	],
	conclusion: {
		titre: 'Cette charte tu signeras et au club on t’acceptera !',
		texte: ['Et voilà, bienvenue cher nouvel adhérent !', 'Dès à présent, ensemble on grimpera et on canyonnera !']
	}
};
