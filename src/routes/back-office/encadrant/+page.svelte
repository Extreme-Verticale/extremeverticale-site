<script lang="ts">
    import { page } from "$app/state";
    import CarteEvenement from "#lib/CarteEvenement.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    // Retour après « Sortir » ou « Rentrer du matériel » (?materiel=sorti|rentre).
    const MESSAGES: Record<string, string> = {
        sorti: "La sortie de matériel est enregistrée.",
        rentre: "Le retour du matériel est enregistré.",
    };
    // Retour après « Créer un événement » (?cree=S-005).
    const cree = $derived(page.url.searchParams.get("cree"));
    const nomCree = $derived(data.evenements?.find((e) => e.cle === cree)?.nom);
    const message = $derived(
        cree
            ? nomCree
                ? `L’événement « ${nomCree} » est créé.`
                : "L’événement est créé."
            : MESSAGES[page.url.searchParams.get("materiel") ?? ""],
    );
</script>

<svelte:head>
    <title>Mon espace encadrant · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Mon espace encadrant</h1>
        {#if message}<p class="bo-message-ok" role="status">{message}</p>{/if}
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
                <a class="bo-tuile bo-tuile-activite" data-type={t} href="/back-office/encadrant/materiel?type={t}">
                    <span class="bo-tuile-icone" aria-hidden="true">
                        {#if t === "canyon"}
                            <!-- Descendeur en 8 (canyon) : petit anneau en haut, grand anneau en bas -->
                            <svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="3.2" /><circle cx="12" cy="15.5" r="5.8" /></svg>
                        {:else}
                            <!-- Mousqueton (escalade) : corps en D incliné, doigt légèrement écarté -->
                            <svg viewBox="0 0 24 24"><g transform="rotate(25 12 12)"><path d="M16.6 17.6C14.6 21.2 6.9 21.6 6 16.6L7.4 6.6C8.1 2.6 14.2 2.3 16.1 5.6" /><path d="M17.6 7.6 16.6 17.6" /><path d="M16.5 10.2h1.6M16.3 12.4h1.6" /></g></svg>
                        {/if}
                    </span>
                    <span class="bo-tuile-contenu">
                        <span class="bo-tuile-titre"
                            >Gérer les sorties matériel <span class="bo-tuile-mot">{t === "canyon" ? "canyon" : "escalade"}</span></span
                        >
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
