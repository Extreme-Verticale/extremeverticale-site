<script lang="ts">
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
        <div class="entete-section">
            <h2>Frais de covoiturage pour les sorties</h2>
        </div>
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
            <h3>Précisions</h3>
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
</section>
