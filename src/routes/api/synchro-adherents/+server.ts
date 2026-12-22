// Appelé chaque nuit par Vercel (« crons » de vercel.json), qui envoie CRON_SECRET.
// « ?simulation=1 » : compte ce qui changerait, sans rien écrire.
import { createHash, timingSafeEqual } from 'node:crypto';
import { json } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { synchroConfiguree, synchroniserAdherents } from '#lib/server/synchro-adherents.ts';
import type { RequestHandler } from './$types';

const empreinte = (v: string) => createHash('sha256').update(v).digest();

export const GET: RequestHandler = async ({ request, url }) => {
	const recu = request.headers.get('authorization') ?? '';
	if (!env.CRON_SECRET || !timingSafeEqual(empreinte(recu), empreinte(`Bearer ${env.CRON_SECRET}`))) {
		return json({ ok: false }, { status: 401 });
	}
	if (!synchroConfiguree()) return json({ ok: false, message: 'Synchronisation non configurée' }, { status: 503 });
	try {
		const bilan = await synchroniserAdherents({ simulation: url.searchParams.get('simulation') === '1' });
		console.log('Synchronisation des adhérents :', JSON.stringify(bilan));
		return json({ ok: true, ...bilan });
	} catch (erreur) {
		console.error('Synchronisation des adhérents impossible :', erreur);
		return json({ ok: false, message: 'Synchronisation impossible' }, { status: 500 });
	}
};
