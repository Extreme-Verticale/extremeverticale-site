<script lang="ts">
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    const membre = $derived(data.membre);
    const activites = $derived(
        [
            membre.encadrantSoiree ? "soirée" : "",
            membre.encadrantEscalade ? "escalade" : "",
            membre.encadrantCanyon ? "canyon" : "",
        ]
            .filter(Boolean)
            .join(", ")
            .replace(/, ([^,]*)$/, " et $1")
    );
</script>

<svelte:head>
    <title>Espace encadrant · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <div class="entete-section">
            <h2>Espace encadrant</h2>
        </div>
        <p class="bo-infos-intro">Vous êtes encadrant(e) en {activites}.</p>
        <p class="bo-bientot">Le contenu de cet espace sera ajouté prochainement.</p>
    </div>
</section>
