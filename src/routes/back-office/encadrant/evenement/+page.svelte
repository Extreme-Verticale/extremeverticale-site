<script lang="ts">
    import { enhance } from "$app/forms";
    import ChampsEvenement from "#lib/ChampsEvenement.svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();
    const membre = $derived(data.membre);
    const nomEncadrant = $derived(`${membre.prenom} ${membre.nom}`.trim());

    // Valeurs gardées en cas d'erreur, formulaire vidé après succès.
    const precedent = $derived(form?.creation && "valeurs" in form.creation ? form.creation.valeurs : null);
    let envoiCreation = $state(false);
</script>

<svelte:head>
    <title>Créer un événement · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Créer un événement</h1>

        <!-- 1. Créer un événement (ajouté à l'onglet « Evenements ») -->
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h3>Créer un événement</h3>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant"
                    ><span aria-hidden="true">←</span> Mon espace encadrant</a
                >
            </div>
            {#if form?.creation && "ok" in form.creation}
                <p class="bo-message-ok" role="status">
                    L’événement « {form.creation.nom} » est créé{form.creation.cle ? ` (clé ${form.creation.cle})` : ""}.
                </p>
            {/if}
            <form
                method="POST"
                action="?/creer"
                class="bo-formulaire-evenement"
                use:enhance={() => {
                    envoiCreation = true;
                    return async ({ update }) => {
                        await update();
                        envoiCreation = false;
                    };
                }}
            >
                <ChampsEvenement valeurs={precedent} activites={data.activites} encadrants={data.encadrants} {nomEncadrant} />
                <div class="bo-champ-large bo-formulaire-actions">
                    <button type="submit" class="bouton plein" disabled={envoiCreation}>
                        {envoiCreation ? "Enregistrement…" : "Créer l’événement"}
                    </button>
                    {#if form?.creation && "erreur" in form.creation}
                        <p class="bo-erreur" role="alert">{form.creation.erreur}</p>
                    {/if}
                </div>
            </form>
        </div>
    </div>
</section>
