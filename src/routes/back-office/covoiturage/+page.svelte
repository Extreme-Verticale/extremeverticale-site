<script lang="ts">
    import { enhance } from "$app/forms";
    import { tick } from "svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();
    // Lieu de covoiturage habituel (onglet « Adherents ») : affiché à jour après un enregistrement.
    const lieu = $derived(form?.enregistre ? form.valeur : data.membre.covoiturage);
    let edition = $state(false);
    let enregistrement = $state(false);
    let enregistre = $state(false);
    let minuterie: ReturnType<typeof setTimeout> | undefined;
    let saisie: HTMLInputElement | undefined = $state();
    async function editer() {
        clearTimeout(minuterie);
        enregistre = false;
        edition = true;
        await tick();
        saisie?.focus();
        saisie?.select();
    }

    // Frais de covoiturage : coût du trajet par voiture, au départ de Saint-Pierre.
    const zonesCovoiturage = [
        ["Entre-Deux", "", 15],
        ["Langevin/Cap Blanc, Tevelave", "", 35],
        ["Plaine des Palmistes", "Bras Noir, Taka 1", 40],
        ["Cilaos", "", 45],
        ["Nord", "St Denis, St Marie, St Suzanne", 50],
        ["Est", "Salazie, Taka 3, Cascade du chien", 65],
    ] as const;
    // Nombre moyen de participants par voiture (hors encadrants).
    const participantsParVoiture = [1, 1.5, 2, 2.5, 3, 3.5, 4];
    const formatNombre = (n: number) => String(n).replace(".", ",");
</script>

<svelte:head>
    <title>Covoiturage · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section id="covoiturage" class="section bo-section bo-page-covoit">
    <div class="conteneur">
        <h1 class="visuellement-cache">Covoiturage</h1>
        <!-- Lieu de covoiturage habituel : même champ que dans « Mes informations » -->
        <div class="bo-materiel bo-partie-haut">
        <h3>Lieu de covoiturage habituel</h3>
        <div class="bo-covoit-lieu">
            <span class="bo-covoit-lieu-libelle">Mon lieu de covoiturage habituel</span>
            {#if edition}
                <form
                    method="POST"
                    action="?/covoiturage"
                    class="bo-edition"
                    use:enhance={() => {
                        enregistrement = true;
                        return async ({ result, update }) => {
                            await update({ reset: false });
                            enregistrement = false;
                            if (result.type === "success") {
                                edition = false;
                                enregistre = true;
                                minuterie = setTimeout(() => (enregistre = false), 7000);
                            }
                        };
                    }}
                >
                    <label class="visuellement-cache" for="lieu-covoiturage">Lieu de covoiturage habituel</label>
                    <input
                        bind:this={saisie}
                        id="lieu-covoiturage"
                        name="valeur"
                        type="text"
                        maxlength="120"
                        value={form && !form.enregistre ? form.valeur : lieu}
                        placeholder="Ex. : Saint-Pierre, parking du front de mer"
                        onkeydown={(e) => {
                            if (e.key === "Escape") edition = false;
                        }}
                    />
                    <button type="submit" class="bouton plein bo-petit-bouton" disabled={enregistrement}>
                        {enregistrement ? "Enregistrement…" : "Enregistrer"}
                    </button>
                    <button type="button" class="bouton bo-petit-bouton" onclick={() => (edition = false)}>Annuler</button>
                    {#if form?.erreur}<p class="bo-erreur" role="alert">{form.erreur}</p>{/if}
                </form>
            {:else}
                <span class="bo-valeur">
                    <strong>{lieu || "Non renseigné"}</strong>
                    <button
                        type="button"
                        class="bo-editer"
                        onclick={editer}
                        aria-label="Modifier : lieu de covoiturage habituel"
                        title="Modifier"
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
                            ><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg
                        >
                    </button>
                    {#if enregistre}<span class="bo-ok" role="status">Enregistré</span>{/if}
                </span>
            {/if}
            <a class="bo-covoit-lien" href="/back-office/informations">Voir toutes mes informations →</a>
        </div>
        </div>

        <div class="bo-materiel">
        <h3>Frais de covoiturage pour les sorties</h3>
        <p class="bo-covoit-intro">Ces frais ont été votés par le conseil d’administration pour la saison 2026-2027.</p>

        <div class="bo-tableau-defile">
            <table class="bo-tableau-covoit">
                <caption class="visuellement-cache">
                    Coût par participant selon la zone et le nombre moyen de participants par voiture
                </caption>
                <thead>
                    <tr>
                        <th scope="col" rowspan="3">Zone</th>
                        <th scope="col" rowspan="3">Coût trajet par voiture</th>
                        <th scope="colgroup" colspan={participantsParVoiture.length} class="bo-covoit-titre">
                            Coût par participant
                        </th>
                    </tr>
                    <tr>
                        <th scope="colgroup" colspan={participantsParVoiture.length} class="bo-covoit-sous-titre">
                            Nombre de participants / voiture (moyenne)
                        </th>
                    </tr>
                    <tr>
                        {#each participantsParVoiture as n (n)}
                            <th scope="col" class="bo-covoit-n">{formatNombre(n)}</th>
                        {/each}
                    </tr>
                </thead>
                <tbody>
                    {#each zonesCovoiturage as [zone, detail, cout] (zone)}
                        <tr>
                            <th scope="row">
                                <strong>{zone}</strong>{#if detail}&nbsp;({detail}){/if}
                            </th>
                            <td class="bo-covoit-cout">{cout}&nbsp;€</td>
                            {#each participantsParVoiture as n (n)}
                                <td class="bo-covoit-part">{Math.round(cout / n)}&nbsp;€</td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>

        <div class="bo-precisions">
            <h3>Explications</h3>
            <p>
                Les frais de covoiturage couvrent le carburant, l’usure et l’entretien de la voiture, ainsi que
                tout élément inhérent au trajet (nettoyage, fatigue, etc.). Le coût de chaque trajet est calculé
                au départ de Saint-Pierre (départ unique).
            </p>
            <p>
                Les encadrants ne participent pas aux frais de covoiturage (et ne sont pas comptabilisés dans les
                calculs).
            </p>
            <p>
                Pour le calcul : faire une moyenne du nombre de personnes (hors encadrants) par voiture afin que
                <span class="bo-souligne">chaque conducteur perçoive la même somme</span>.
            </p>
            <p>Prévoir de la monnaie, un virement, un Wero <strong class="bo-souligne">le jour J</strong>&nbsp;! :)</p>
            <p>Merci pour votre participation&nbsp;!</p>
            <p class="bo-exemple">
                Exemple : 5 participants + 1 cadre dans 2 voitures pour un canyon à Sainte-Suzanne.<br />
                Moyenne de 2,5 participants par voiture = 20&nbsp;€ par personne.<br />
                Le 5ᵉ passager verse 10&nbsp;€ à chacun des 2 conducteurs.
            </p>
        </div>
        </div>
    </div>
</section>
