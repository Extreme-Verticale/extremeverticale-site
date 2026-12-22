<script lang="ts">
    import { afterNavigate } from "$app/navigation";
    import { page } from "$app/state";
    import { club } from "#lib/contenu.ts";
    import type { LayoutProps } from "./$types";

    let { data, children }: LayoutProps = $props();
    const membre = $derived(data.membre);

    // Deux espaces : celui des membres (pour tous) et celui des encadrants
    // (colonne « Encadrant Soirée », « Encadrant Escalade » ou « Encadrant Canyon » à « oui » dans l'onglet Adherents).
    const estEncadrant = $derived(membre.encadrantSoiree || membre.encadrantEscalade || membre.encadrantCanyon);
    const dansEspaceEncadrant = $derived(page.url.pathname.startsWith("/back-office/encadrant"));

    // Pages de chaque espace, affichées sous l'en-tête.
    const ongletsMembres = [
        ["/back-office", "Mon espace"],
        ["/back-office/covoiturage", "Covoiturage"],
        ["/back-office/informations", "Mes informations"],
        ["/back-office/location-combi", "Location combi"],
    ] as const;
    // Espace encadrant : les événements, puis le matériel de chaque activité que la personne encadre.
    const ongletsEncadrant = $derived([
        ["/back-office/encadrant", "Événements"],
        ...(membre.encadrantCanyon ? [["/back-office/encadrant/materiel?type=canyon", "Matériel canyon"]] : []),
        ...(membre.encadrantEscalade ? [["/back-office/encadrant/materiel?type=escalade", "Matériel escalade"]] : []),
    ]);
    // Onglet de la page affichée ; créer, gérer et archives font partie de « Événements ».
    const ongletActif = $derived(
        page.url.pathname === "/back-office/encadrant/materiel"
            ? `/back-office/encadrant/materiel?type=${page.data.typeChoisi}`
            : dansEspaceEncadrant
              ? "/back-office/encadrant"
              : page.url.pathname,
    );
    // Petits écrans : la barre d'onglets défile pour montrer l'onglet de la page affichée.
    let barreOnglets: HTMLElement | undefined = $state();
    afterNavigate(() => {
        const actif = barreOnglets?.querySelector<HTMLElement>('[aria-current="page"]');
        if (barreOnglets && actif) barreOnglets.scrollLeft = actif.offsetLeft - barreOnglets.offsetLeft - 16;
    });
    const onglets = $derived(dansEspaceEncadrant ? ongletsEncadrant : ongletsMembres);
</script>

<header class="bo-barre">
    <div class="conteneur bo-barre-in">
        <a href="/" class="marque">
            <span class="marque-logo"
                ><img
                    src="/logo-ev-104.png"
                    srcset="/logo-ev-52.png 1x, /logo-ev-104.png 2x, /logo-ev-156.png 3x"
                    alt=""
                    width="52"
                    height="38"
                /></span
            >
            <span class="bo-titre">{membre.prenom} {membre.nom}</span>
        </a>
        <div class="bo-barre-droite">
            <!-- Réseaux sociaux du club -->
            <div class="bo-boite bo-reseaux">
                <a href={club.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                    <svg viewBox="0 0 24 24" aria-hidden="true"
                        ><path
                            d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.6v3.3h2.7V22H14v-10.2h2.7l.4-3.3z"
                        /></svg
                    >
                </a>
                <a href={club.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube">
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="trait"
                        ><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" /><path
                            d="M10.2 9.2v5.6l4.6-2.8z"
                            class="plein"
                        /></svg
                    >
                </a>
                <a
                    href={club.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="trait"
                        ><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle
                            cx="17.3"
                            cy="6.7"
                            r="0.9"
                            class="plein"
                        /></svg
                    >
                </a>
            </div>

            <!-- Bascule entre l'espace membres et l'espace encadrant (encadrants seulement) -->
            {#if estEncadrant}
                <a
                    class="bo-boite bo-bascule"
                    href={dansEspaceEncadrant ? "/back-office" : "/back-office/encadrant"}
                    title={dansEspaceEncadrant ? "Passer à l’espace membres" : "Passer à l’espace encadrant"}
                >
                    <span class="bo-bascule-texte"
                        ><span class="bo-bascule-long">Espace&nbsp;</span>{dansEspaceEncadrant ? "encadrant" : "membres"}</span
                    >
                    <span class="visuellement-cache"
                        >— {dansEspaceEncadrant ? "passer à l’espace membres" : "passer à l’espace encadrant"}</span
                    >
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="trait"
                        ><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" /></svg
                    >
                </a>
            {/if}

            <form method="POST" action="/back-office?/deconnexion">
                <button type="submit" class="bo-deconnexion" aria-label="Se déconnecter" title="Se déconnecter">
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                        ><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path
                            d="M21 12H9"
                        /></svg
                    >
                </button>
            </form>
        </div>
    </div>
</header>

<!-- Pages de l'espace en cours, sous l'en-tête -->
<nav class="bo-onglets" aria-label={dansEspaceEncadrant ? "Espace encadrant" : "Espace membres"}>
    <div class="conteneur bo-onglets-in" bind:this={barreOnglets}>
        {#each onglets as [href, label] (href)}
            <a
                {href}
                aria-current={href === ongletActif ? "page" : undefined}
                >{label}</a
            >
        {/each}
    </div>
</nav>

<main>
    {@render children()}
</main>
