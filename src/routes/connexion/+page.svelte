<script lang="ts">
    import { enhance } from "$app/forms";
    import Photo from "#lib/Photo.svelte";
    import type { PageProps } from "./$types";

    let { form }: PageProps = $props();
    let envoiEnCours = $state(false);

    const erreur = (champ: string) =>
        (form?.erreurs as Record<string, string> | undefined)?.[champ];
</script>

<svelte:head>
    <title>Connexion · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="page-connexion">
    <!-- Même photo que le bandeau de la page d'accueil -->
    <div class="connexion-fond" aria-hidden="true">
        <Photo
            nom="hero-canyon"
            alt=""
            sizes="100vw"
            position="62% 55%"
            loading="eager"
            fetchpriority="high"
        />
    </div>

    <div class="connexion-carte">
        <a href="/" class="connexion-logo" aria-label="Retour à l’accueil">
            <img
                src="/logo-ev-104.png"
                srcset="/logo-ev-52.png 1x, /logo-ev-104.png 2x, /logo-ev-156.png 3x"
                alt="Extrême Verticale"
                width="78"
                height="57"
            />
        </a>
        <h1>Espace membres</h1>

        {#if erreur("general")}
            <p class="message-erreur" role="alert">{erreur("general")}</p>
        {/if}

        <form
            method="POST"
            class="connexion-formulaire"
            use:enhance={() => {
                envoiEnCours = true;
                return async ({ update }) => {
                    await update({ reset: false });
                    envoiEnCours = false;
                };
            }}
        >
            <div class="champ">
                <label for="email">Adresse e-mail</label>
                <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    maxlength="200"
                    autocomplete="username"
                    inputmode="email"
                    autocapitalize="none"
                    spellcheck="false"
                    value={form?.email ?? ""}
                    aria-invalid={erreur("email") ? "true" : undefined}
                />
                {#if erreur("email")}<small class="erreur">{erreur("email")}</small>{/if}
            </div>

            <div class="champ">
                <label for="licence">Numéro de licence FFME</label>
                <input
                    id="licence"
                    name="licence"
                    type="password"
                    required
                    maxlength="30"
                    autocomplete="current-password"
                    aria-invalid={erreur("licence") ? "true" : undefined}
                />
                {#if erreur("licence")}<small class="erreur">{erreur("licence")}</small>{/if}
            </div>

            <button type="submit" class="bouton plein" disabled={envoiEnCours}>
                {envoiEnCours ? "Connexion…" : "Se connecter"}
            </button>
        </form>

        <a href="/" class="bouton connexion-retour">← Retour au site</a>
    </div>
</main>
