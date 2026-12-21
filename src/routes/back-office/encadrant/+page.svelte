<script lang="ts">
    import CarteEvenement from "#lib/CarteEvenement.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
</script>

<svelte:head>
    <title>Mon espace encadrant · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Mon espace encadrant</h1>
        <div class="bo-accueil-encadrant">
            <a class="bo-tuile" href="/back-office/encadrant/evenement">
                <span class="bo-tuile-icone" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>
                </span>
                <span class="bo-tuile-contenu">
                    <span class="bo-tuile-titre">Créer un événement</span>
                    <span class="bo-tuile-texte">Ajouter une sortie, une soirée ou un autre événement au calendrier du club.</span>
                </span>
            </a>
            {#each data.types as t (t)}
                <a class="bo-tuile" href="/back-office/encadrant/materiel?type={t}">
                    <span class="bo-tuile-icone" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></svg>
                    </span>
                    <span class="bo-tuile-contenu">
                        <span class="bo-tuile-titre">Gérer les sorties matériel {t === "canyon" ? "canyon" : "escalade"}</span>
                        <span class="bo-tuile-texte"
                            >Sortir, rentrer et assigner le matériel {t === "canyon" ? "de canyon" : "d’escalade"}.</span
                        >
                    </span>
                </a>
            {/each}
        </div>

        <div class="bo-materiel">
            <div class="bo-entete-partie">
                <h2 class="bo-partie-titre">Événements</h2>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant/archives"
                    >Voir les événements archivés</a
                >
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
