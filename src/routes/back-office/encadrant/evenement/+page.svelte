<script lang="ts">
    import { enhance } from "$app/forms";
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
            <h3>Créer un événement</h3>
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
                <label class="bo-champ bo-champ-large">
                    <span>Nom de l’événement *</span>
                    <input name="nom" required maxlength="100" value={precedent?.nom ?? ""} placeholder="Ex. : Canyon de Trou Blanc" />
                </label>
                <label class="bo-champ">
                    <span>Date *</span>
                    <input name="date" type="date" required value={precedent?.date ?? ""} />
                </label>
                <label class="bo-champ">
                    <span>Activité *</span>
                    <select name="activite" required>
                        <option value="" disabled selected={!precedent?.activite}>Choisir…</option>
                        {#each data.activites as a (a)}
                            <option value={a} selected={precedent?.activite === a}>{a}</option>
                        {/each}
                    </select>
                </label>
                <label class="bo-champ">
                    <span>Lieu</span>
                    <input name="lieu" maxlength="100" value={precedent?.lieu ?? ""} />
                </label>
                <label class="bo-champ">
                    <span>Niveau min</span>
                    <input name="niveau" maxlength="60" value={precedent?.niveau ?? ""} placeholder="Ex. : Passeport jaune" />
                </label>
                <label class="bo-champ">
                    <span>Nombre de places</span>
                    <input name="places" type="number" min="1" max="999" inputmode="numeric" value={precedent?.places ?? ""} />
                </label>
                <label class="bo-champ">
                    <span>Encadrant</span>
                    <input name="encadrant" maxlength="100" value={precedent?.encadrant ?? nomEncadrant} />
                </label>
                <label class="bo-champ bo-champ-large">
                    <span>Commentaire de l’encadrant</span>
                    <textarea name="commentaire" rows="3" maxlength="500" placeholder="Ex. : RV au parking à 7 h, prévoir le pique-nique"
                        >{precedent?.commentaire ?? ""}</textarea
                    >
                </label>
                <label class="bo-case bo-champ-large">
                    <input type="checkbox" name="inscription" value="oui" checked={precedent ? precedent.inscription : true} />
                    Nécessite une inscription (l’événement apparaît dans l’espace membres)
                </label>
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
