<script lang="ts">
    import { page } from "$app/state";
    import type { LayoutProps } from "./$types";

    let { data, children }: LayoutProps = $props();
    const membre = $derived(data.membre);
    let menuOuvert = $state(false);
    // En-tête commun aux pages du back office : la page principale (sorties, emprunt matériel)
    // et les pages « Covoiturage » et « Mes informations ».
    const liens = [
        ["/back-office", "Mon espace"],
        ["/back-office/covoiturage", "Covoiturage"],
        ["/back-office/informations", "Mes informations"],
    ] as const;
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
        <div class="barre-droite">
            <nav id="menu" class:ouvert={menuOuvert}>
                {#each liens as [href, label] (href)}
                    <a
                        {href}
                        aria-current={href.split("#")[0] === page.url.pathname ? "page" : undefined}
                        onclick={() => (menuOuvert = false)}>{label}</a
                    >
                {/each}
            </nav>
            <form method="POST" action="/back-office?/deconnexion">
                <button
                    type="submit"
                    class="bo-deconnexion"
                    aria-label="Se déconnecter"
                    title="Se déconnecter"
                >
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
                        ><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path
                            d="M16 17l5-5-5-5"
                        /><path d="M21 12H9" /></svg
                    >
                </button>
            </form>
            <button
                class="burger"
                aria-expanded={menuOuvert}
                aria-controls="menu"
                onclick={() => (menuOuvert = !menuOuvert)}
            >
                Menu
            </button>
        </div>
    </div>
</header>

<main>
    {@render children()}
</main>
