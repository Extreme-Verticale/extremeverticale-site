// Envoi des e-mails du site (formulaire de contact, demande de retour de matériel), via le compte Gmail du club
// (serveur SMTP de Gmail + « mot de passe d'application »). Voir CONFIGURATION.md.
import nodemailer from 'nodemailer';
import * as env from '$app/env/private';

export type MessageContact = {
	nom: string;
	email: string;
	telephone: string;
	sujet: string;
	message: string;
	date: string;
};

const expediteur = () => env.GMAIL_USER;
// Google affiche le mot de passe d'application par groupes de 4 lettres : on retire les espaces.
const motDePasse = () => env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
const destinataire = () => env.CONTACT_EMAIL || env.GMAIL_USER;

export const courrielConfigure = () => Boolean(expediteur() && motDePasse());

// Retire les retours à la ligne pour qu'aucun champ ne puisse ajouter d'en-tête au message.
const surUneLigne = (v: string) => v.replace(/[\r\n]+/g, ' ').trim();

const creerTransport = () =>
	nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 465,
		secure: true,
		auth: { user: expediteur(), pass: motDePasse() }
	});

/** Demande à un membre de rendre le matériel du club qu'il a encore. Les réponses arrivent à l'adresse du club. */
export async function envoyerDemandeRetour(m: {
	email: string;
	nom: string;
	pieces: string[];
	sortie: string;
	date: string;
	encadrant: string;
	/** En copie : la personne qui a assigné le matériel. */
	copie?: { nom: string; email: string } | null;
}) {
	const lignes = [
		`Bonjour ${m.nom.split(/\s+/)[0]},`,
		``,
		`Tu as encore du matériel du club, prêté pour « ${m.sortie} »${m.date ? ` (${m.date})` : ''} :`,
		``,
		...m.pieces.map((p) => `- ${p}`),
		``,
		`Merci de le rapporter au club dès que possible.`,
		`Si tu l'as déjà rendu, réponds simplement à cet e-mail pour nous le dire.`,
		``,
		`À bientôt,`,
		m.encadrant,
		`Extrême Verticale`
	];
	await creerTransport().sendMail({
		from: { name: 'Extrême Verticale', address: expediteur()! },
		to: { name: surUneLigne(m.nom), address: surUneLigne(m.email) },
		...(m.copie ? { cc: { name: surUneLigne(m.copie.nom), address: surUneLigne(m.copie.email) } } : {}),
		replyTo: destinataire(),
		subject: surUneLigne(`Matériel du club à rendre — ${m.sortie}`),
		text: lignes.join('\n')
	});
}

export async function envoyerMessage(m: MessageContact) {
	const transport = creerTransport();

	const lignes = [
		`Nouveau message envoyé depuis le site extremeverticale.re`,
		``,
		`Date : ${m.date}`,
		`Nom : ${m.nom}`,
		`E-mail : ${m.email}`,
		`Téléphone : ${m.telephone || '—'}`,
		`Sujet : ${m.sujet}`,
		``,
		m.message,
		``,
		`— Répondez directement à cet e-mail pour écrire à ${m.nom}.`
	];

	await transport.sendMail({
		from: { name: 'Site Extrême Verticale', address: expediteur()! },
		to: destinataire(),
		replyTo: { name: surUneLigne(m.nom), address: surUneLigne(m.email) },
		subject: surUneLigne(`[Site] ${m.sujet} — ${m.nom}`),
		text: lignes.join('\n')
	});
}
