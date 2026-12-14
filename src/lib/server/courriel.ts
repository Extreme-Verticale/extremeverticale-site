// Envoi par e-mail des messages du formulaire de contact, via le compte Gmail du club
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

export async function envoyerMessage(m: MessageContact) {
	const transport = nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 465,
		secure: true,
		auth: { user: expediteur(), pass: motDePasse() }
	});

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
