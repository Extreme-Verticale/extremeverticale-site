<script lang="ts">
    import { enhance } from "$app/forms";
    import { tick } from "svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();
    const membre = $derived(data.membre);

    // Champs de « Mes informations » modifiables par le membre (même liste côté serveur).
    type Champ =
        | "covoiturage"
        | "preferencesAlimentaires"
        | "tailleCombi"
        | "casque"
        | "descendeur"
        | "longe"
        | "baudrierEscalade"
        | "baudrierCanyon"
        | "combinaison"
        | "bidon"
        | "sac";
    // Réponses possibles pour le matériel (même liste côté serveur).
    const CHOIX_TAILLE_COMBI = ["T0", "T1", "T2", "T3", "T4", "T5", "T6"];
    const CHOIX_MATERIEL = ["", "Je ne suis pas équipé(e)"]; // "" = Non renseigné (équipé)
    let champEnEdition: string | null = $state(null);
    let enregistrement = $state(false);
    let saisie: HTMLInputElement | HTMLSelectElement | undefined = $state();

    // Mention « Enregistré » : visible 7 secondes après l'enregistrement, à côté du champ modifié.
    let champEnregistre: string | null = $state(null);
    let minuterieEnregistre: ReturnType<typeof setTimeout> | undefined;
    function montrerEnregistre(champ: string) {
        clearTimeout(minuterieEnregistre);
        champEnregistre = champ;
        minuterieEnregistre = setTimeout(() => (champEnregistre = null), 7000);
    }

    async function editer(champ: string) {
        clearTimeout(minuterieEnregistre);
        champEnregistre = null;
        champEnEdition = champ;
        await tick();
        saisie?.focus();
        if (saisie instanceof HTMLInputElement) saisie.select();
    }
    // Fiche « Correspondance des tailles » : au survol (ordinateur), ou au toucher (mobile).
    let correspondanceOuverte = $state(false);
    const correspondances = [
        ["T0 · XS", "1,50 à 1,60 m", "moins de 55 kg"],
        ["T1 · S", "1,55 à 1,65 m", "55 à 60 kg"],
        ["T2 · M", "1,65 à 1,75 m", "60 à 72 kg"],
        ["T3 · L", "1,75 à 1,85 m", "70 à 85 kg"],
        ["T4 · XL", "1,80 à 1,85 m", "80 à 90 kg"],
        ["T5 · XXL", "1,85 à 1,90 m", "90 à 105 kg"],
        ["T6 · XXXL", "1,90 à 1,95 m", "105 à 115 kg"],
        ["T7 · 4XL", "1,95 à 2,00 m", "115 à 125 kg max."],
        ["T8 · 5XL", "plus de 2,00 m", "125 à 135 kg"],
    ] as const;
</script>

<svelte:head>
    <title>Mes informations · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section id="informations" class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Mes informations</h1>
        <div class="bo-materiel bo-partie-haut">
            <h3>À quoi ça sert</h3>
            <p class="bo-infos-intro">
                Ces données seront préremplies quand vous vous inscrirez à l’une des activités. Vous pourrez les
                modifier si besoin au cas par cas, lors de vos inscriptions aux activités.
            </p>
        </div>
        <div class="bo-materiel">
            <h3>Général</h3>
            <dl class="bo-infos">
                {@render champEditable("covoiturage", "Lieu de covoiturage habituel", membre.covoiturage, "Ex. : Saint-Pierre, parking du front de mer", 120)}
                {@render champEditable("preferencesAlimentaires", "Préférences alimentaires", membre.preferencesAlimentaires, "Ex. : végétarien, sans gluten, allergie aux arachides", 200)}
            </dl>
        </div>

        <!-- Matériel : colonnes de l'onglet « Adherents », ligne du membre (par son e-mail) -->
        <div class="bo-materiel">
            <h3>Mon équipement</h3>
            <ul class="bo-materiel-puces">
                <li>
                    «&nbsp;Je ne suis pas équipé(e)&nbsp;» signifie que vous avez besoin que le club vous fournisse
                    du matériel pour les sorties.
                </li>
                <li>«&nbsp;Non renseigné&nbsp;» signifie que vous n’avez pas besoin d’emprunter de matériel.</li>
            </ul>
            <div class="bo-materiel-grille">
                <div>
                    <h4>Escalade</h4>
                    <dl class="bo-infos">
                        {@render champEditable("casque", "Casque", data.materiel?.casque ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("descendeur", "Assureur + Mousqueton", data.materiel?.descendeur ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("longe", "Longe", data.materiel?.longe ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("baudrierEscalade", "Baudrier escalade", data.materiel?.baudrierEscalade ?? "", "", 60, CHOIX_MATERIEL)}
                    </dl>
                </div>
                <div>
                    <h4>Canyon</h4>
                    <dl class="bo-infos">
                        {@render champEditable("casque", "Casque", data.materiel?.casque ?? "", "", 60, CHOIX_MATERIEL, "casqueCanyon")}
                        {@render champEditable("baudrierCanyon", "Baudrier canyon", data.materiel?.baudrierCanyon ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("combinaison", "Combinaison", data.materiel?.combinaison ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("tailleCombi", "Taille de combi", data.materiel?.tailleCombi ?? "", "", 30, CHOIX_TAILLE_COMBI)}
                        {@render champEditable("bidon", "Bidon", data.materiel?.bidon ?? "", "", 60, CHOIX_MATERIEL)}
                        {@render champEditable("sac", "Sac", data.materiel?.sac ?? "", "", 60, CHOIX_MATERIEL)}
                    </dl>
                </div>
            </div>
        </div>
    </div>
</section>

{#snippet champEditable(
    champ: Champ,
    libelle: string,
    valeur: string,
    exemple: string,
    max: number,
    choix: string[] | null = null,
    ident: string = champ,
)}
    <dt>{libelle}</dt>
    <dd>
        {#if champEnEdition === ident}
            <form
                method="POST"
                action="?/modifier"
                class="bo-edition"
                use:enhance={() => {
                    enregistrement = true;
                    return async ({ result, update }) => {
                        await update({ reset: false });
                        enregistrement = false;
                        if (result.type === "success") {
                            champEnEdition = null;
                            montrerEnregistre(ident);
                        }
                    };
                }}
            >
                <input type="hidden" name="champ" value={champ} />
                <label class="visuellement-cache" for="champ-{ident}">{libelle}</label>
                {#if choix}
                    <select
                        bind:this={saisie}
                        id="champ-{ident}"
                        name="valeur"
                        onkeydown={(e) => {
                            if (e.key === "Escape") champEnEdition = null;
                        }}
                    >
                        {#each choix as option (option)}
                            <option value={option} selected={option === (form?.champ === champ ? form.valeur : valeur)}
                                >{option || "Non renseigné"}</option
                            >
                        {/each}
                    </select>
                {:else}
                    <input
                        bind:this={saisie}
                        id="champ-{ident}"
                        name="valeur"
                        type="text"
                        maxlength={max}
                        value={form?.champ === champ ? form.valeur : valeur}
                        placeholder={exemple}
                        onkeydown={(e) => {
                            if (e.key === "Escape") champEnEdition = null;
                        }}
                    />
                {/if}
                <button type="submit" class="bouton plein bo-petit-bouton" disabled={enregistrement}>
                    {enregistrement ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" class="bouton bo-petit-bouton" onclick={() => (champEnEdition = null)}>
                    Annuler
                </button>
                {#if form?.champ === champ && form.erreur && champEnEdition === ident}
                    <p class="bo-erreur" role="alert">{form.erreur}</p>
                {/if}
            </form>
        {:else}
            <span class="bo-valeur">
                <span
                    class:bo-a-preter={valeur.startsWith("Je ne suis pas équipé") || valeur.startsWith("J’ai besoin")}>{valeur || "Non renseigné"}</span
                >
                <button
                    type="button"
                    class="bo-editer"
                    onclick={() => editer(ident)}
                    aria-label="Modifier : {libelle}"
                    title="Modifier"
                >
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                        ><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg
                    >
                </button>
                {#if champ === "tailleCombi"}
                    {@render correspondanceTailles()}
                {/if}
            </span>
            {#if champEnregistre === ident}
                <span class="bo-ok" role="status">Enregistré</span>
            {/if}
        {/if}
    </dd>
{/snippet}

{#snippet correspondanceTailles()}
    <span
        class="bo-survol"
        class:ouvert={correspondanceOuverte}
        role="presentation"
        onmouseleave={() => (correspondanceOuverte = false)}
    >
        <button
            type="button"
            class="bo-survol-lien"
            aria-expanded={correspondanceOuverte}
            aria-controls="correspondance-tailles"
            onclick={() => (correspondanceOuverte = !correspondanceOuverte)}
            onkeydown={(e) => {
                if (e.key === "Escape") correspondanceOuverte = false;
            }}
        >
            Voir le tableau de correspondance
        </button>
        <span class="bo-survol-carte" id="correspondance-tailles" role="tooltip">
            <strong class="bo-survol-titre">Correspondance des tailles</strong>
            <table>
                <thead>
                    <tr><th scope="col">Taille</th><th scope="col">Hauteur</th><th scope="col">Poids</th></tr>
                </thead>
                <tbody>
                    {#each correspondances as [taille, hauteur, poids] (taille)}
                        <tr><th scope="row">{taille}</th><td>{hauteur}</td><td>{poids}</td></tr>
                    {/each}
                </tbody>
            </table>
        </span>
    </span>
{/snippet}
