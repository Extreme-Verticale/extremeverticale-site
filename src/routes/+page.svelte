<script lang="ts">
    import { club, activites, adhesion, salle, charte } from "#lib/contenu.ts";

    const annee = new Date().getFullYear();
    let menuOuvert = $state(false);
</script>

<svelte:head>
    <title>{club.nom} — Escalade et canyonisme à Saint-Pierre</title>
    <meta
        name="description"
        content="Club d’escalade et de canyonisme affilié à la FFME. Salle au gymnase Gaston Richardson, Saint-Pierre."
    />
</svelte:head>

<header class="barre">
    <div class="conteneur barre-in">
        <a href="#haut" class="marque"
            ><img
                src="/logo-ev.png"
                alt=""
                width="52"
                height="38"
            />{club.nom}</a
        >
        <button
            class="burger"
            aria-expanded={menuOuvert}
            aria-controls="menu"
            onclick={() => (menuOuvert = !menuOuvert)}>Menu</button
        >
        <nav id="menu" class:ouvert={menuOuvert}>
            {#each [["#activites", "Activités"], ["#adherer", "Adhérer"], ["#salle", "Salle et horaires"], ["#charte", "Charte"]] as [href, label] (href)}
                <a {href} onclick={() => (menuOuvert = false)}>{label}</a>
            {/each}
        </nav>
    </div>
</header>

<main id="haut">
    <section class="hero">
        <div class="conteneur hero-grille">
            <div>
                <p class="surtitre">
                    Club sportif · <a href={club.federation.url}
                        >{club.federation.nom}</a
                    >
                </p>
                <h1>Escalade<br /><span>&amp; canyonisme</span></h1>
                <p class="chapeau">
                    Débutants ou confirmés, venez partager la passion de la
                    verticalité, en salle à Saint-Pierre et sur toute l’île.
                </p>
                <div class="actions">
                    <a class="bouton plein" href="#adherer">Adhérer au club</a>
                    <a class="bouton" href="#salle">Horaires de la salle</a>
                </div>
            </div>
            <img
                class="hero-logo"
                src="/logo-ev.png"
                alt="Logo {club.nom}"
                width="600"
                height="439"
            />
        </div>
    </section>

    <section id="activites" class="section">
        <div class="conteneur">
            <h2>Activités</h2>
            <div class="grille">
                {#each activites as a (a.titre)}
                    <article class="carte">
                        <h3>{a.titre}</h3>
                        <ul>
                            {#each a.points as p (p)}<li>{p}</li>{/each}
                        </ul>
                        {#if a.lien}<a class="lien-fleche" href={a.lien.url}
                                >{a.lien.texte}</a
                            >{/if}
                    </article>
                {/each}
            </div>
        </div>
    </section>

    <section id="adherer" class="section alt">
        <div class="conteneur">
            <h2>Adhérer au club</h2>
            <p class="intro">{adhesion.intro}</p>
            <ol class="etapes">
                <li>
                    <h3>Certificat médical</h3>
                    {#each adhesion.certificat as t (t)}<p>{t}</p>{/each}
                </li>
                <li>
                    <h3>Paiement</h3>
                    <ul>
                        {#each adhesion.paiement as t (t)}<li>{t}</li>{/each}
                    </ul>
                    <p class="petit">Où va cet argent ?</p>
                    <ul class="petit">
                        {#each adhesion.repartition as t (t)}<li>{t}</li>{/each}
                    </ul>
                </li>
                <li>
                    <h3>Formulaire d’inscription</h3>
                    <p>Formulaire à remplir en ligne.</p>
                    <a class="bouton plein" href={club.formulaire}
                        >Remplir le formulaire</a
                    >
                </li>
                <li>
                    <h3>Lettre d’information</h3>
                    <p>
                        Demandez à rejoindre la <a href={club.listeDiffusion}
                            >liste de diffusion</a
                        > pour recevoir les informations du club par mail (environ
                        1 par mois).
                    </p>
                </li>
            </ol>
        </div>
    </section>

    <section id="salle" class="section">
        <div class="conteneur deux-col">
            <div>
                <h2>Salle et horaires</h2>
                <address>
                    {#each salle.adresse as l (l)}<span>{l}</span>{/each}
                </address>
                <p><a href="mailto:{club.email}">{club.email}</a></p>
            </div>
            <div>
                <table class="horaires">
                    <tbody>
                        {#each salle.horaires as h (h.jour)}
                            <tr>
                                <th scope="row">{h.jour}</th>
                                <td
                                    >{h.heures}{#if h.note}<small
                                            >{h.note}</small
                                        >{/if}</td
                                >
                            </tr>
                        {/each}
                    </tbody>
                </table>
                <p class="petit">{salle.remarque}</p>
            </div>
        </div>
    </section>

    <section id="charte" class="section alt">
        <div class="conteneur etroit">
            <h2>Charte</h2>
            {#each charte.intro as t (t)}<p class="intro">{t}</p>{/each}
            {#each charte.regles as r, i (r.titre)}
                <div class="regle">
                    <span class="num">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                        <h3>{r.titre}</h3>
                        {#each r.texte as t (t)}<p>{t}</p>{/each}
                    </div>
                </div>
            {/each}
            <div class="conclusion">
                <h3>{charte.conclusion.titre}</h3>
                {#each charte.conclusion.texte as t (t)}<p>{t}</p>{/each}
            </div>
        </div>
    </section>
</main>

<footer>
    <div class="conteneur pied">
        <p>
            © {annee}
            {club.nom} ·
            <a href={club.facebook}>Facebook EV</a> ·
            <a href="mailto:{club.email}">Contact</a>
        </p>
    </div>
</footer>
