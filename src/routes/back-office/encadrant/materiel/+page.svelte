<script lang="ts">
    import MaterielParticipants from "#lib/MaterielParticipants.svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();

    const dateCourte = (iso: string) => {
        const [a, m, j] = iso.split("-");
        return a && m && j ? `${j}/${m}/${a}` : iso;
    };
</script>

<svelte:head>
    <title>Sortir du matériel · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Sortir du matériel</h1>

        <!-- 2. Sortir du matériel (colonnes « Confié – … » de « Log Événements ») -->
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h3>Sortir du matériel</h3>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant"
                    ><span aria-hidden="true">←</span> Mon espace encadrant</a
                >
            </div>
            {#if data.evenements === null}
                <p class="bo-bientot">La liste des événements est momentanément indisponible.</p>
            {:else if data.evenements.length === 0}
                <p class="bo-bientot">Aucun événement avec inscription ces 14 derniers jours ni à venir.</p>
            {:else}
                <form method="GET" action="" class="bo-choix-evenement">
                    <label class="bo-champ">
                        <span>Événement</span>
                        <select name="evenement" onchange={(e) => e.currentTarget.form?.requestSubmit()}>
                            <option value="" selected={!data.choisi}>Choisir un événement…</option>
                            {#each data.evenements as s (s.cle)}
                                <option value={s.cle} selected={data.choisi?.cle === s.cle}>
                                    {dateCourte(s.date)} · {s.nom || s.lieu} ({s.activite})
                                </option>
                            {/each}
                        </select>
                    </label>
                    <noscript><button type="submit" class="bouton">Afficher</button></noscript>
                </form>

                {#if data.choisi}
                    {#if data.participants === null}
                        <p class="bo-bientot">Les inscriptions sont momentanément indisponibles.</p>
                    {:else if data.pieces.length === 0}
                        <p class="bo-bientot">Pas de matériel à sortir pour ce type d’activité.</p>
                    {:else if data.participants.length === 0}
                        <p class="bo-bientot">Personne n’est encore inscrit à cet événement.</p>
                    {:else}
                        <MaterielParticipants
                            cle={data.choisi.cle}
                            liste={data.participants}
                            pieces={data.pieces}
                            tailles={data.tailles}
                            action="?evenement={encodeURIComponent(data.choisi.cle)}&/confier"
                            resultat={form?.confie ?? null}
                        />
                    {/if}
                {/if}
            {/if}
        </div>
    </div>
</section>
