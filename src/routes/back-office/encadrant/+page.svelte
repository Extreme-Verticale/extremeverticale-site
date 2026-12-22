<script lang="ts">
    import { page } from "$app/state";
    import CarteEvenement from "#lib/CarteEvenement.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    // Retour après « Créer un événement » (?cree=S-005) ou « Enregistrer les modifications » (?modifie=S-005).
    const cree = $derived(page.url.searchParams.get("cree"));
    const cle = $derived(cree ?? page.url.searchParams.get("modifie"));
    const nom = $derived(data.evenements?.find((e) => e.cle === cle)?.nom);
    const message = $derived(
        !cle
            ? ""
            : cree
              ? nom
                  ? `L’événement « ${nom} » est créé.`
                  : "L’événement est créé."
              : nom
                ? `Les modifications de « ${nom} » sont enregistrées.`
                : "Les modifications sont enregistrées.",
    );
</script>

<svelte:head>
    <title>Événements · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Événements du club</h1>
        {#if message}<p class="bo-message-ok" role="status">{message}</p>{/if}
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h2 class="bo-partie-titre">Événements</h2>
                <div class="bo-entete-actions">
                    <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant/archives"
                        >Voir les événements archivés</a
                    >
                    <a class="bouton plein bo-petit-bouton bo-creer" href="/back-office/encadrant/evenement">Créer un événement</a>
                </div>
            </div>
            {#if data.evenements === null}
                <p class="bo-bientot">La liste des événements est momentanément indisponible.</p>
            {:else if data.evenements.length === 0}
                <p class="bo-bientot">Aucun événement pour le moment.</p>
            {:else}
                <div class="bo-cartes-sorties">
                    {#each data.evenements as e (e.cle)}
                        <CarteEvenement {e} />
                    {/each}
                </div>
            {/if}
        </div>
    </div>
</section>
