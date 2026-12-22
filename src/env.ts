// Variables d'environnement (à renseigner dans Vercel → Settings → Environment Variables).
// Toutes sont facultatives : sans elles, le site affiche le contenu de secours de contenu.ts.
import { defineEnvVars } from '@sveltejs/kit/env';

const facultative = (description: string) => ({
	schema: (valeur: string | undefined) => (valeur?.trim() ? valeur.trim() : undefined),
	description
});

export const variables = defineEnvVars({
	GOOGLE_SERVICE_ACCOUNT_EMAIL: facultative('Adresse e-mail du compte de service Google'),
	GOOGLE_PRIVATE_KEY: facultative('Clé privée du compte de service (champ private_key du fichier JSON)'),
	GOOGLE_SHEET_ID: facultative('ID du classeur Google Sheets commun à toutes les feuilles'),
	SHEET_ID_SORTIES: facultative('ID d’un classeur séparé pour la feuille « Evenements »'),
	SHEET_ID_TARIFS: facultative('ID d’un classeur séparé pour la feuille « Tarifs »'),
	SHEET_ID_FORMULAIRE: facultative('ID d’un classeur séparé pour la feuille « Formulaire »'),
	GMAIL_USER: facultative('Adresse Gmail qui envoie les messages du formulaire (extremeverticale@gmail.com)'),
	GMAIL_APP_PASSWORD: facultative('Mot de passe d’application Gmail (16 lettres)'),
	CONTACT_EMAIL: facultative('Adresse qui reçoit les messages (par défaut : GMAIL_USER)'),
	SHEET_ID_ADHERENTS: facultative('ID d’un classeur séparé pour la feuille « Adherents » (espace membres)'),
	SHEET_ID_INSCRIPTIONS: facultative('ID du fichier des inscriptions (synchronisation des adhérents, lecture seule)'),
	CRON_SECRET: facultative('Clé secrète envoyée par Vercel pour lancer la synchronisation de nuit'),
	SESSION_SECRET: facultative('Clé secrète qui signe les sessions de l’espace membres (par défaut : dérivée de la clé Google)')
});
