# Configuration : Google Sheets + Vercel

Le site lit ses **sorties**, **actualités** et **tarifs** dans Google Sheets. Il écrit les messages du **formulaire de contact** dans une autre feuille.
Tant qu'une feuille n'est pas branchée, le site affiche le contenu de secours (`src/lib/contenu.ts`). Il ne tombe donc jamais en panne.

## 1. Les feuilles Google

Créez un classeur Google Sheets avec ces onglets : `Evenements`, `Log Événements`, `Adherents`, `Tarifs` et `Formulaire de contact`. Les noms doivent être **exacts**.
La section « Actualités » de la page d’accueil est générée depuis l’onglet `Evenements` : les 6 prochains événements, avec un bouton « Je m’inscris » quand « Nécessite inscription ? » vaut `oui`.
Vous pouvez aussi répartir les onglets dans plusieurs classeurs : voir l'étape 4.

| Onglet | Colonnes (ligne 1) | Remarques |
|---|---|---|
| `Evenements` | Clé (remplie automatiquement par le site : S-001, S-002…), Date, Nom, Nécessite inscription ? (`oui` : l’événement apparaît dans l’espace membres, avec inscription ; vide : il n’y apparaît pas), Activité, Lieu, Niveau, Places max, Encadrants (un ou plusieurs noms séparés par des virgules ; liste déroulante alimentée par l’onglet « Listes »), Commentaire pour membres uniquement (visible seulement dans l’espace membres), Commentaire public (affiché aussi dans « Actualités » sur la page d’accueil), Archivé (`oui` : l’événement n’apparaît plus nulle part sur le site ; vide : il apparaît normalement), Auto limite inscription (`oui` : les inscriptions se ferment, bouton « Complet », quand le nombre d’inscrits atteint « Places max » ; vide : pas de limite), Date limite inscription (JJ/MM/AAAA, dernier jour pour s’inscrire : fermeture ce soir-là à minuit ; vide : pas de date limite), Affiche public (`oui` : l’événement apparaît dans « Actualités » sur la page d’accueil ; vide : il n’y apparaît pas), Visible encadrants uniquement (`oui` : seuls les encadrants voient l’événement, jamais affiché sur la page d’accueil ; vide : tous les membres le voient) | Seules les sorties à venir s'affichent (12 au maximum). Date au format `20/12/2026` ou `2026-12-20`. |
| `Log Événements` | Clé (la même que dans `Evenements`), Statut (« Inscrit » ou « Désinscrit », rempli par le site ; à la désinscription, les colonnes « Demandé – … » sont vidées ; une ligne « Désinscrit » est ignorée, et une réinscription remet la même ligne à « Inscrit »), Nom, Prénom, Email, Date, Activité, Titre de l’activité, Lieu, Niveau, puis le matériel « Demandé – … » pour l’escalade et le canyon | Une ligne par inscription, ajoutée par le back office avec le matériel **demandé**. Le matériel vraiment sorti, assigné et rentré est dans `Matériel sorti`. |
| `Tarifs` | Libellé, Montant, Détail, Début, Fin, Lien | « Montant » en chiffres : le site ajoute « € ». « Début » et « Fin » : dates de l'adhésion au format `01/09/2026`, affichées sous le tarif (« Du 1er septembre 2026 au 31 août 2027 »).<br>« Lien » : adresse de la page d'adhésion **HelloAsso**. Le bouton « Adhérer sur HelloAsso » utilise le premier lien renseigné. Un autre lien sur une autre ligne ajoute un lien « Adhérer à ce tarif ». Sans lien, le bouton renvoie vers l'ancien formulaire. |
| `Formulaire de contact` | Date, Nom, E-mail, Téléphone, Sujet, Message | Laissez seulement la ligne d'en-têtes : le site ajoute une ligne par message. |

Des modèles prêts à importer se trouvent dans le dossier `modeles-google-sheets/`. Pour chacun : *Fichier → Importer → Importer* le fichier CSV, puis choisissez *Insérer de nouvelles feuilles*. Renommez ensuite l'onglet si besoin.

Les majuscules et les accents des en-têtes n'ont pas d'importance : « Debut » et « Début » marchent tous les deux.

### Ajouter une photo à une actualité

1. Mettez la photo dans votre **Google Drive** (n'importe quel dossier, par exemple « Photos site »).
2. Clic droit sur la photo → **Partager** → dans « Accès général », choisissez **Tous les utilisateurs disposant du lien** (en lecteur).
3. Cliquez sur **Copier le lien** et collez-le dans la colonne **Photo** de la ligne de l'actualité.

La photo s'affiche en petit carré à droite de l'actualité (recadrée au centre). Un lien direct vers une image hébergée ailleurs (commençant par `https://`) fonctionne aussi. Laissez la case vide pour une actualité sans photo. Si la photo n'apparaît pas, vérifiez le partage (étape 2).

## 2. Le compte de service Google (le « robot » qui lit les feuilles)

1. Allez sur https://console.cloud.google.com/ et créez un projet, par exemple « site-extreme-verticale ».
2. Ouvrez *API et services → Bibliothèque*, cherchez **Google Sheets API**, puis cliquez sur **Activer**.
3. Ouvrez *API et services → Identifiants → Créer des identifiants → Compte de service*. Donnez-lui un nom (« site-ev »), puis cliquez sur **OK**. Aucun rôle n'est nécessaire.
4. Ouvrez le compte de service créé, puis l'onglet **Clés** : *Ajouter une clé → Créer une clé → JSON*. Un fichier `.json` est téléchargé.
   **Ce fichier est secret.** Ne l'envoyez à personne et ne le mettez jamais sur GitHub.
5. Dans chaque classeur Google Sheets, cliquez sur **Partager**, ajoutez l'adresse du compte de service (`client_email` dans le JSON, du type `site-ev@….iam.gserviceaccount.com`) en tant que **Éditeur**, puis décochez « Envoyer une notification ».

## 3. Vercel

1. Créez un compte sur https://vercel.com avec **Continue with GitHub**.
2. Cliquez sur *Add New… → Project*, importez le dépôt `extremeverticale-site`, puis cliquez sur **Deploy**. Vercel détecte SvelteKit tout seul.
3. Ouvrez *Settings → Environment Variables* et ajoutez :

| Nom | Valeur |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` du fichier JSON |
| `GOOGLE_PRIVATE_KEY` | `private_key` du fichier JSON, en entier, de `-----BEGIN PRIVATE KEY-----` à `-----END PRIVATE KEY-----\n` |
| `GOOGLE_SHEET_ID` | ID du classeur : la partie entre `/d/` et `/edit` dans son adresse |

4. Ouvrez *Deployments*, puis cliquez sur **⋯ → Redeploy** pour prendre en compte les variables.

## 4. Feuilles dans des classeurs séparés (facultatif)

Si un onglet est dans un autre classeur, ajoutez la variable correspondante avec l'ID de ce classeur :
`SHEET_ID_SORTIES` (onglet `Evenements`), `SHEET_ID_TARIFS`, `SHEET_ID_FORMULAIRE` (onglet `Formulaire de contact`), `SHEET_ID_ADHERENTS` (onglets `Adherents` et `Log Événements`).
L'onglet doit toujours porter le nom indiqué à l'étape 1. Pensez à partager ce classeur avec le compte de service.

## 5. Recevoir les messages du formulaire par e-mail

Chaque message du formulaire est **envoyé par e-mail** au club et **archivé** dans la feuille `Formulaire de contact`. Il suffit qu'une des deux voies fonctionne pour qu'aucun message ne soit perdu.
L'e-mail part du compte Gmail du club, grâce à un **mot de passe d'application**. Ce n'est pas le mot de passe du compte, mais un code de 16 lettres réservé au site.

1. Connectez-vous à Google avec **extremeverticale@gmail.com**.
2. Activez la **validation en deux étapes**, si ce n'est pas déjà fait : https://myaccount.google.com/signinoptions/twosv
3. Créez un mot de passe d'application : https://myaccount.google.com/apppasswords. Nom : « Site web ». Google affiche alors 16 lettres.
4. Dans Vercel, ajoutez les variables suivantes, puis redéployez :

| Nom | Valeur |
|---|---|
| `GMAIL_USER` | `extremeverticale@gmail.com` |
| `GMAIL_APP_PASSWORD` | les 16 lettres, avec ou sans espaces |
| `CONTACT_EMAIL` | *(facultatif)* une autre adresse pour recevoir les messages |


Pour répondre à un visiteur, il suffit de faire **Répondre** à l'e-mail reçu : la réponse part directement vers son adresse.
Si vous changez le mot de passe du compte Gmail, Google annule les mots de passe d'application. Il faut alors en recréer un.

## 6. Le nom de domaine

Dans Vercel, ouvrez *Settings → Domains* et ajoutez `extremeverticale.re` et `www.extremeverticale.re`. Vercel affiche alors les entrées DNS à créer chez OVH : une entrée A pour le domaine et une entrée CNAME pour `www`. Remplacez les entrées GitHub Pages actuelles par celles-ci. Vercel délivre ensuite le certificat HTTPS automatiquement.

## Bon à savoir

- **Délai de mise à jour** : une modification dans une feuille apparaît sur le site en **1 minute environ** (cache).
- **Sécurité du formulaire** : les messages sont écrits tels quels, sans qu'une formule puisse s'exécuter dans le tableur. Un champ piège invisible filtre les robots simples.
- **Tester en local** : copiez `.env.example` en `.env`, remplissez-le, puis lancez `npm run dev`.

## Synchronisation des adhérents

Chaque nuit (vers 2 h, heure de La Réunion), Vercel appelle `/api/synchro-adherents`. Le site lit le fichier des
inscriptions (onglets « Feuille1 » et « Licences saisies ») et met à jour « Adherents » en reliant les personnes par
leur numéro de licence : il ajoute les nouveaux, corrige nom, prénom et e-mail, complète un téléphone vide. Il ne
supprime personne et ne touche pas aux autres colonnes.

Variables Vercel nécessaires (sans elles, rien ne se passe) :

- `SHEET_ID_INSCRIPTIONS` : ID du fichier des inscriptions, partagé en **Lecteur** avec le compte de service ;
- `CRON_SECRET` : longue clé aléatoire, envoyée par Vercel à chaque appel.

Ne sont pas ajoutées, mais comptées dans les journaux Vercel : les personnes sans licence saisie, avec un e-mail
invalide, ou partageant leur e-mail avec un autre adhérent (l'espace membres reconnaît chacun à son e-mail).
