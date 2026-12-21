<script lang="ts">
    import { club, adhesion } from "#lib/contenu.ts";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();

    const enEuros = (montant: string) =>
        /\d/.test(montant) && !/€|euro/i.test(montant) ? `${montant.trim()} €` : montant;
    // Un bouton de paiement par tarif : son propre lien, sinon le lien d'adhésion général.
    const lienDe = (lien?: string) => lien || data.lienAdhesion;
    const annee = new Date().getFullYear();
</script>

<svelte:head>
    <title>Adhérer au club · Extrême Verticale</title>
    <meta
        name="description"
        content="Les étapes pour adhérer à Extrême Verticale : inscription et paiement sur HelloAsso, licence FFME, attestation de santé."
    />
</svelte:head>

<header class="barre">
    <div class="conteneur barre-in">
        <a href="/" class="marque" aria-label="Retour à l’accueil">
            <span class="marque-logo"
                ><img
                    src="/logo-ev-104.png"
                    srcset="/logo-ev-52.png 1x, /logo-ev-104.png 2x, /logo-ev-156.png 3x"
                    alt="Extrême Verticale"
                    width="52"
                    height="38"
                /></span
            ><span class="adh-barre-titre">Adhérer au club</span>
        </a>
        <a class="bouton adh-retour" href="/">← Retour au site</a>
    </div>
</header>

<main class="section adh-page">
    <div class="conteneur adh-conteneur">
        <!-- Repris de la section « Adhésion » de la page d'accueil -->
        <section class="adh-inclus" aria-labelledby="adh-inclus-titre">
            <h2 id="adh-inclus-titre">Compris dans l’adhésion</h2>
            <ul class="coches">
                {#each adhesion.inclus as t (t)}<li>{t}</li>{/each}
            </ul>
        </section>

        <h1>Étapes d’inscription</h1>
        <p class="adh-intro">Trois étapes pour rejoindre le club et obtenir votre licence FFME.</p>
        <ol class="adh-etapes">
            <!-- Étape 1 : HelloAsso -->
            <li class="adh-etape">
                <div class="adh-numero"><span>Étape</span> 1</div>
                <div class="adh-corps">
                    <h2>Inscrivez-vous et payez sur HelloAsso</h2>
                    <p>
                        Cliquez sur le bouton qui correspond à votre inscription, adulte ou enfant, puis remplissez
                        le ou les formulaires et effectuez le ou les paiements.
                    </p>

                    {#if data.tarifs.length}
                        <div class="adh-tarifs">
                            {#each data.tarifs as t (t.libelle)}
                                <div class="adh-tarif">
                                    <p class="adh-tarif-nom">{t.libelle}</p>
                                    {#if t.montant}<p class="adh-tarif-prix">
                                            {enEuros(t.montant)} <span>pour l’année*</span>
                                        </p>{/if}
                                    {#if t.detail}<p class="adh-tarif-detail">{t.detail}</p>{/if}
                                    {#if t.periode}<p class="adh-tarif-detail">{t.periode}</p>{/if}
                                    {#if lienDe(t.lien)}
                                        <a
                                            class="bouton plein adh-payer"
                                            href={lienDe(t.lien)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Payer sur HelloAsso
                                        </a>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    {:else if data.lienAdhesion}
                        <a class="bouton plein adh-payer" href={data.lienAdhesion} target="_blank" rel="noopener noreferrer">
                            Payer sur HelloAsso
                        </a>
                    {/if}

                    <p class="adh-note">* Comprenant l’assurance de base. Un complément d’assurance est possible.</p>
                    <p class="adh-enfants">{adhesion.enfants}</p>
                </div>
            </li>

            <!-- Étape 2 : e-mail MyFFME -->
            <li class="adh-etape">
                <div class="adh-numero"><span>Étape</span> 2</div>
                <div class="adh-corps">
                    <h2>
                        Vous recevez un e-mail de MyFFME
                        <svg class="adh-icone" viewBox="0 0 24 24" aria-hidden="true"
                            ><path d="M3 6h18v12H3z M3 6l9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /></svg
                        >
                    </h2>
                    <p>Après votre inscription, la fédération vous écrit.</p>
                    <p>Si vous êtes primo-licencié(e), vous devrez créer votre compte MyFFME.</p>
                </div>
            </li>

            <!-- Étape 3 : attestation ou certificat -->
            <li class="adh-etape">
                <div class="adh-numero"><span>Étape</span> 3</div>
                <div class="adh-corps">
                    <h2>Validez votre licence sur MyFFME</h2>
                    <p>
                        Connectez-vous sur
                        <a href="https://myffme.fr/authentification" target="_blank" rel="noopener noreferrer"
                            >myffme.fr/authentification</a
                        >.
                    </p>
                    <div class="adh-deux">
                        <p>
                            Remplissez, en ligne, une <strong>attestation de santé</strong>, ou transmettez un
                            <strong>certificat médical</strong> de non contre-indication à la pratique de l’escalade
                            et/ou du canyon.
                        </p>
                        <p>L’attestation ou le certificat est à importer directement par vous sur votre espace MyFFME.</p>
                    </div>
                    <p class="adh-alerte">
                        L’un de ces deux documents est à fournir impérativement pour valider la licence. Tant que la
                        licence n’est pas validée, vous n’avez pas accès à la salle ni aux activités.
                    </p>
                </div>
            </li>

        </ol>

        {#if data.lienAdhesion}
            <div class="adh-fin">
                <a class="bouton plein adh-payer" href={data.lienAdhesion} target="_blank" rel="noopener noreferrer">
                    Payer sur HelloAsso
                </a>
            </div>
        {/if}
    </div>
</main>

<footer>
    <div class="conteneur pied">
        <p>
            © {annee}
            {club.nom} ·
            <a href={club.facebook}>Facebook</a> ·
            <a href={club.instagram}>Instagram</a> ·
            <a href={club.youtube}>YouTube</a>
        </p>
    </div>
</footer>
