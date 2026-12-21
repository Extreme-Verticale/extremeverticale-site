<script lang="ts">
    import CarteEvenement from "#lib/CarteEvenement.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
</script>

<svelte:head>
    <title>Événements archivés · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Événements archivés</h1>
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h2 class="bo-partie-titre">Événements archivés</h2>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant"
                    ><span aria-hidden="true">←</span> Retour à mon espace encadrant</a
                >
            </div>
            <p class="bo-sortir-aide">
                Les événements dont la colonne « Archivé » vaut « oui » dans l’onglet « Evenements », du plus récent au
                plus ancien. Ils n’apparaissent plus ailleurs sur le site&nbsp;: effacez « oui » pour les y remettre.
            </p>
            {#if data.evenements === null}
                <p class="bo-bientot">La liste des événements archivés est momentanément indisponible.</p>
            {:else if data.evenements.length === 0}
                <p class="bo-bientot">Aucun événement archivé pour le moment.</p>
            {:else}
                <div class="bo-cartes-sorties">
                    {#each data.evenements as e (e.cle)}
                        <CarteEvenement {e} archive />
                    {/each}
                </div>
            {/if}
        </div>
    </div>
</section>
