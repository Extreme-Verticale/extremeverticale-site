// Tout le texte du site est ici : pour changer un horaire, un tarif ou un lien,
// il suffit de modifier ce fichier puis de relancer « npm run build ».

export const club = {
    nom: "Extrême Verticale",
    accroche: "Club sportif — Escalade et canyonisme",
    federation: { nom: "FFME", url: "https://www.ffme.fr/" },
    email: "extremeverticale@gmail.com",
    facebook: "https://www.facebook.com/ExtremeVerticale/",
    listeDiffusion: "https://groups.google.com/g/extreme-verticale",
    formulaire: "https://forms.gle/ebFo7d8qyov4XP9t6",
    tableauSorties:
        "https://docs.google.com/spreadsheets/d/13lcFM1pEL4sGwC1N7V3AQNG4yFQXUnJ1GOw--SKUYvk/htmlview#gid=779314838",
};

export const activites = [
    {
        titre: "Escalade",
        points: [
            "Voie en salle (permanence de 3 créneaux horaires par semaine)",
            "Sorties en extérieur",
        ],
        lien: { texte: "Suivre sur Facebook", url: club.facebook },
    },
    {
        titre: "Canyonisme",
        points: [
            "Sorties régulières sur toute l’île",
            "Entraînement en salle (1 créneau par semaine sur inscription)",
        ],
        lien: {
            texte: "Aller au tableau des sorties",
            url: club.tableauSorties,
        },
    },
    {
        titre: "Formation",
        points: [
            "Apprenez à être autonome dans votre pratique en toute sécurité",
            "Transmettez vos compétences pour faire vivre le club",
        ],
    },
];

export const adhesion = {
    intro: "L’adhésion compte pour 1 an du 1er septembre au 31 août. Possibilité de faire une séance d’essai de septembre à novembre.",
    certificat: [
        "Certificat médical récent contenant la mention : « non contre-indication de la pratique de l’escalade et du canyonisme ».",
        "Valable 3 ans.",
    ],
    paiement: [
        "Tarif 2022-2023 : 210 € (hors assurances complémentaires facultatives)",
        "Tarif de mi-année [1er février 2023 – 31 août 2023] : 150 € (hors assurances complémentaires facultatives) — pas de séance d’essai",
        "Règlement en une seule fois par virement uniquement.",
    ],
    repartition: [
        "Assurance personnelle : forfait de base + part facultative",
        "FFME : fonctionnement de la fédération au niveau national",
        "Club : renouvellement du matériel et maintenance de la salle",
    ],
};

export const salle = {
    adresse: [
        "Gymnase Gaston Richardson",
        "Route Départementale 29",
        "97410 Saint-Pierre",
    ],
    horaires: [
        { jour: "Lundi", heures: "18h30 – 21h30" },
        {
            jour: "Mardi",
            heures: "18h30 – 21h30",
            note: "à partir d’octobre : début à 19h30",
        },
        { jour: "Jeudi", heures: "18h30 – 21h30" },
    ],
    remarque: "Salle fermée les jours fériés",
};

export const charte = {
    intro: [
        "Bienvenue à toi cher grimpeur(se), cher canyonneur(se) ! Tu as choisi notre club pour assouvir ta passion de la verticalité, te faire plaisir et te dépasser… Toute l’équipe d’Extrême Verticale t’en remercie !",
        "Ici, aucune différence entre débutants et stars du mono-doigt.",
        "Tous les pratiquants se doivent de respecter quelques règles de base…",
    ],
    regles: [
        {
            titre: "La sécu avant tout !",
            texte: [
                "Il y a des règles bien précises en canyon et en escalade qui permettent tout simplement de rester en vie.",
                "L’encadrant est ton maître Yoda.",
                "Débutant ou confirmé, ses consignes tu respecteras, en cas de doute, tu lui demanderas et attentif à ton binôme tu resteras.",
            ],
        },
        {
            titre: "Le respect et la convivialité, c’est la base !",
            texte: [
                "Quand tu arrives, te présenter à l’encadrant tu n’oublieras pas, en te rappelant son bénévolat !",
                "À la salle ou en sortie, toi et les zot’ tu respecteras et l’esprit d’équipe tu cultiveras.",
                "De la séance de quanti à la 3e mi-temps, participer tu pourras et créatif tu seras pour contribuer à la convivialité !",
            ],
        },
        {
            titre: "Merci le club pour le matos !",
            texte: [
                "Le club te prête du matériel, chance extraordinaire !",
                "Grand soin tu en prendras, à sa place tu le rangeras et bon usage tu en feras.",
                "En route vers l’autonomie, dans ton propre matos tu investiras !",
                "Lorsque tu empruntes du matériel, dans les temps impartis tu le ramèneras (pour les combis de canyon : nettoyée et séchée) ou ton droit d’emprunt pour l’année tu perdras !",
                "Le matériel cassé ou perdu, du club ou d’un autre adhérent, à tes frais tu remplaceras… et ton coup tu paieras !",
            ],
        },
        {
            titre: "La fin de séance arrive toujours trop vite…",
            texte: [
                "Dix minutes avant la fin, de grimper tu stopperas et le matériel (le tien et celui qui traîne) tu rangeras.",
                "Les séances se poursuivent parfois au resto ou autour d’un verre.",
                "Le bienvenu tu seras !",
            ],
        },
        {
            titre: "Sortie en extérieur : l’apothéose !",
            texte: [
                "Lorsqu’une sortie extérieure est programmée, t’y inscrire tu pourras et avec l’encadrant contact tu prendras.",
                "Pour que tout le monde profite de la sortie (y compris l’encadrant), ses consignes strictement tu respecteras et à préparer et transporter le matos tu contribueras.",
            ],
        },
        {
            titre: "Sauv’ nout’ planet !",
            texte: [
                "En falaise ou en canyon, aucun déchet tu ne laisseras ! Le covoiturage tu privilégieras.",
            ],
        },
        {
            titre: "Club sympa recherche gentil bénévole…",
            texte: [
                "Ce club est ce que ses adhérents en font.",
                "Il n’y a pas que des encadrants, chacun peut s’y investir en y apportant ses motivations et propositions.",
                "Impliqué dans les moments importants de la vie du club tu seras (rééquipements, AG, soirées, etc.).",
                "Plutôt qu’en consommateur petit roi, en adhérent responsable tu te comporteras !",
            ],
        },
    ],
    conclusion: {
        titre: "Cette charte tu signeras et au club on t’acceptera !",
        texte: [
            "Et voilà, bienvenue cher nouvel adhérent !",
            "Dès à présent, ensemble on grimpera et on canyonnera !",
        ],
    },
};
