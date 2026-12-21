<script lang="ts">
    const LIEN_LOCATION_COMBI =
        "https://www.helloasso.com/associations/extreme-verticale/boutiques/location-combinaison-sortie-canyon-extreme-verticale";
</script>

<svelte:head>
    <title>Location combi · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Location combi</h1>
        <div class="bo-materiel bo-partie-haut">
            <h3>Location de combinaisons de canyon</h3>
            <p class="bo-location-texte">
                Vous pouvez louer une combinaison de canyon au club pour 10&nbsp;€ pour votre sortie canyon. Cliquez sur
                le bouton ci-dessous pour payer.
            </p>
            <a class="bouton plein bouton-combi" href={LIEN_LOCATION_COMBI} target="_blank" rel="noopener noreferrer">
                Louer une combi
            </a>
        </div>
    </div>
</section>
