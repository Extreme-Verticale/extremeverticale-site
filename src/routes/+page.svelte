<script lang="ts">
    import { enhance } from "$app/forms";
    import { club, adhesion, salle, charte } from "#lib/contenu.ts";
    import Photo from "#lib/Photo.svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();

    // Section Charte gardée en réserve : passer à true pour la remettre sur le site (menu compris).
    const afficherCharte = false;
    // Alternance des fonds : la section Actualités (fond clair) est facultative.
    const avecActus = $derived(!!data.actualites?.length);

    // Boutons « Adhérer au club » : vers HelloAsso dans un nouvel onglet ;
    // si la feuille Tarifs n'a pas de lien, repli sur la section Adhésion.
    const lienAdherer = $derived(
        data.lienAdhesion
            ? {
                  href: data.lienAdhesion,
                  target: "_blank",
                  rel: "noopener noreferrer",
              }
            : { href: "#adherer" },
    );

    const annee = new Date().getFullYear();
    // Décorations de Noël : affichées du 1er décembre au 6 janvier.
    const aujourdHui = new Date();
    const themeNoel =
        aujourdHui.getMonth() === 11 ||
        (aujourdHui.getMonth() === 0 && aujourdHui.getDate() <= 6);
    let menuOuvert = $state(false);

    let envoiEnCours = $state(false);

    const liens = [
        ["#activites", "Activités"],
        ["#actualites", "Actualités"],
        ["#adherer", "Adhésion"],
        ["#salle", "Lieu et horaires"],
        ...(afficherCharte ? [["#charte", "Charte"]] : []),
        ["#contact", "Contact"],
    ];

    const valeur = (champ: string) =>
        (form && "valeurs" in form
            ? (form.valeurs as Record<string, string>)[champ]
            : "") ?? "";
    const erreur = (champ: string) =>
        form && "erreurs" in form
            ? (form.erreurs as Record<string, string>)[champ]
            : undefined;

    // Montant saisi dans la feuille Tarifs : « 220 » devient « 220 € » (rien n'est ajouté s'il y a déjà € ou « euro »).
    const enEuros = (montant: string) =>
        /\d/.test(montant) && !/€|euro/i.test(montant)
            ? `${montant.trim()} €`
            : montant;
</script>

<svelte:head>
    <title>{club.nom} — Escalade et canyon à Saint-Pierre de la Réunion</title>
    <meta
        name="description"
        content="Club d’escalade et de canyon affilié à la FFME. Salle au gymnase Gaston Richardson, Saint-Pierre, la Réunion."
    />
</svelte:head>

<!-- Icônes des réseaux, utilisées dans la barre du haut et dans « EV sur les réseaux ». -->
{#snippet iconeFacebook(taille: number)}
    <svg
        viewBox="0 0 24 24"
        width={taille}
        height={taille}
        aria-hidden="true"
        focusable="false"
    >
        <path
            fill="#1877F2"
            d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
        />
        <path
            fill="#fff"
            d="M16.67 15.56l.53-3.49h-3.33V9.81c0-.96.47-1.89 1.96-1.89h1.51V4.95s-1.37-.24-2.68-.24c-2.74 0-4.53 1.67-4.53 4.69v2.66H7.08v3.49h3.05V24a12.1 12.1 0 0 0 3.74 0v-8.44h2.8z"
        />
    </svg>
{/snippet}
{#snippet iconeYoutube(taille: number)}
    <svg
        viewBox="0 0 28 20"
        width={taille * 1.33}
        height={taille}
        aria-hidden="true"
        focusable="false"
    >
        <rect width="28" height="20" rx="5" fill="#FF0000" />
        <path fill="#fff" d="M11 5.5v9l8-4.5z" />
    </svg>
{/snippet}
{#snippet iconeInstagram(taille: number, id: string)}
    <svg
        viewBox="0 0 24 24"
        width={taille}
        height={taille}
        aria-hidden="true"
        focusable="false"
    >
        <defs>
            <linearGradient id="insta-degrade-{id}" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stop-color="#FEDA75" />
                <stop offset="0.3" stop-color="#FA7E1E" />
                <stop offset="0.6" stop-color="#D62976" />
                <stop offset="1" stop-color="#4F5BD5" />
            </linearGradient>
        </defs>
        <rect width="24" height="24" rx="6" fill="url(#insta-degrade-{id})" />
        <rect
            x="5"
            y="5"
            width="14"
            height="14"
            rx="4"
            fill="none"
            stroke="#fff"
            stroke-width="1.8"
        />
        <circle
            cx="12"
            cy="12"
            r="3.2"
            fill="none"
            stroke="#fff"
            stroke-width="1.8"
        />
        <circle cx="16.3" cy="7.7" r="1.1" fill="#fff" />
    </svg>
{/snippet}

<header class="barre">
    <div class="conteneur barre-in">
        <a href="#haut" class="marque">
            <span class="marque-logo"
                ><img
                    src="/logo-ev-104.png"
                    srcset="/logo-ev-52.png 1x, /logo-ev-104.png 2x, /logo-ev-156.png 3x"
                    alt=""
                    width="52"
                    height="38"
                />{#if themeNoel}<svg
                        class="bonnet-noel"
                        viewBox="0 0 40 34"
                        aria-hidden="true"
                        ><path
                            d="M5 25 C9 13 19 4 33 6 C29 11 27 17 29 25 Z"
                            fill="#d62839"
                        /><path
                            d="M5 25 C9 13 19 4 33 6"
                            fill="none"
                            stroke="#a51d2d"
                            stroke-width="1.2"
                        /><rect
                            x="2"
                            y="23"
                            width="31"
                            height="8"
                            rx="4"
                            fill="#fff"
                            stroke="#e6e6e6"
                            stroke-width="0.8"
                        /><circle cx="34" cy="6" r="4.2" fill="#fff" stroke="#e6e6e6" stroke-width="0.8" /></svg
                    >{/if}</span
            >{club.nom}
        </a>
        <div class="barre-droite">
            <nav id="menu" class:ouvert={menuOuvert}>
                {#each liens as [href, label] (href)}
                    <a {href} onclick={() => (menuOuvert = false)}>{label}</a>
                {/each}
            </nav>
            <div class="barre-reseaux">
                <a
                    href={club.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                >
                    {@render iconeFacebook(20)}
                </a>
                <a
                    href={club.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    title="YouTube"
                >
                    {@render iconeYoutube(17)}
                </a>
                <a
                    href={club.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                >
                    {@render iconeInstagram(20, "barre")}
                </a>
            </div>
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

<main id="haut">
    <section class="hero">
        <div class="hero-fond" aria-hidden="true">
            <Photo
                nom="hero-canyon"
                alt=""
                sizes="100vw"
                position="62% 55%"
                loading="eager"
                fetchpriority="high"
            />
        </div>
        <div class="conteneur hero-grille">
            <div>
                <p class="surtitre">
                    Club sportif · <a href={club.federation.url}>
                        {club.federation.nom}
                    </a>
                </p>
                <h1 class="hero-titre">
                    <span class="hero-titre-texte">
                        Escalade<br /><span>&amp; canyoning</span>
                    </span>
                    <svg
                        class="carte-reunion"
                        viewBox="-2 -2 66 61"
                        role="img"
                        aria-label="Carte de La Réunion, Saint-Pierre signalé"
                    >
                        <path
                            d="M23 3 L31 4 L38 6 L44 11 L47 15 L49 18 L56 28 L60 35 L58 43 L53 51 L47 53 L39 54 L34.5 51 L26 49 L19.5 44 L15 42 L8.5 32 L4.5 25 L2 20 L6.5 15 L8.5 9 L12 8 L18.5 3 Z"
                            fill="#fff"
                            stroke="currentColor"
                            stroke-width="0.8"
                            stroke-linejoin="round"
                        />
                        <circle cx="28" cy="42" r="2" fill="#044a80" />
                        {#if themeNoel}
                            <!-- Bonnet de Noël posé de biais sur le haut de l'île -->
                            <g class="bonnet-ile" transform="rotate(14 27 4)">
                                <path d="M15 6 C17 -6 27 -13 41 -11 C36 -7 35 -1 38 6 Z" fill="#d62839" />
                                <rect x="13" y="3" width="27" height="6.5" rx="3.25" fill="#fff" />
                                <circle cx="42" cy="-11" r="3.6" fill="#fff" />
                            </g>
                        {/if}
                    </svg>
                </h1>
                <p class="chapeau">
                    Débutants ou confirmés, venez partager votre passion pour la
                    verticalité, en salle à Saint-Pierre et en extérieur sur
                    toute l’île de la Réunion.
                </p>
                <div class="actions hero-actions">
                    <a
                        class="bouton plein bouton-adherer"
                        class:bouton-noel={themeNoel}
                        {...lienAdherer}
                    >
                        Adhérer au club
                        {#if themeNoel}
                            <!-- Branche de houx posée sur le coin du bouton -->
                            <svg class="houx" viewBox="0 0 48 34" aria-hidden="true">
                                <path
                                    d="M24 20 C18 18 14 12 6 13 C9 15 8 18 4 19 C8 20 9 23 7 26 C14 23 18 24 24 20 Z"
                                    fill="#1f7a3d"
                                />
                                <path
                                    d="M24 20 C30 18 34 12 42 13 C39 15 40 18 44 19 C40 20 39 23 41 26 C34 23 30 24 24 20 Z"
                                    fill="#2a9150"
                                />
                                <path d="M7 19 L24 20 L41 19" fill="none" stroke="#155c2d" stroke-width="0.8" />
                                <circle cx="21" cy="17" r="3.6" fill="#d62839" />
                                <circle cx="27" cy="16.5" r="3.6" fill="#c41f30" />
                                <circle cx="24" cy="12" r="3.6" fill="#e0303f" />
                                <circle cx="23" cy="11" r="1" fill="#fff" opacity="0.7" />
                                <circle cx="20" cy="16" r="1" fill="#fff" opacity="0.7" />
                            </svg>
                        {/if}
                    </a>
                    {#if themeNoel}
                        <!-- Père Noël en descente de canyon, encordé sous le bouton (décoration saisonnière) -->
                        <svg class="pere-noel" viewBox="0 28 60 142" aria-hidden="true">
                            <!-- corde : brin tendu jusqu'au descendeur, puis brin de freinage qui pend -->
                            <line x1="30" y1="0" x2="30" y2="112" stroke="#e9b949" stroke-width="2" />
                            <path d="M30 116 C29 130 22 136 23 166" fill="none" stroke="#e9b949" stroke-width="2" />
                            <!-- kit-bag de canyon dans le dos -->
                            <rect x="37" y="96" width="10" height="19" rx="4" fill="#f08a24" />
                            <rect x="37" y="101" width="10" height="2.5" fill="#1d1d1f" />
                            <!-- combinaison néoprène rouge -->
                            <rect x="20" y="93" width="20" height="23" rx="8" fill="#d62839" />
                            <rect x="28.9" y="93" width="2.2" height="23" fill="#fff" />
                            <!-- bras : main haute sur la corde, main basse sur le brin de freinage -->
                            <path d="M37 96 L41 80 L32 66" fill="none" stroke="#d62839" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
                            <path d="M22 97 L17 112 L23 128" fill="none" stroke="#d62839" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
                            <circle cx="23.5" cy="129" r="2.7" fill="#fff" />
                            <!-- baudrier et descendeur en huit -->
                            <rect x="20" y="108" width="20" height="4" fill="#1d1d1f" />
                            <circle cx="30" cy="110" r="3.6" fill="none" stroke="#c9ced6" stroke-width="2" />
                            <circle cx="30" cy="116" r="2.4" fill="none" stroke="#c9ced6" stroke-width="2" />
                            <!-- tête, barbe et casque rouge à bordure blanche et pompon -->
                            <circle cx="30" cy="84" r="6" fill="#f3c9a5" />
                            <path d="M23 84 C23 95 37 95 37 84 C35 88 25 88 23 84 Z" fill="#fff" />
                            <circle cx="28" cy="83" r="0.9" fill="#3a2a20" />
                            <circle cx="32.5" cy="83" r="0.9" fill="#3a2a20" />
                            <path d="M22.5 81 C22.5 71 37.5 71 37.5 81 Z" fill="#d62839" />
                            <rect x="21.5" y="79.5" width="17" height="3" rx="1.5" fill="#fff" />
                            <circle cx="30" cy="72" r="2.6" fill="#fff" />
                            <circle cx="30.8" cy="65" r="2.7" fill="#fff" />
                            <!-- jambes : pieds en appui, chaussons de canyon -->
                            <path d="M25 115 L16 122 L13 131" fill="none" stroke="#d62839" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
                            <path d="M35 115 L29 126 L27 136" fill="none" stroke="#d62839" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
                            <path d="M10 132 L16 133" stroke="#1d1d1f" stroke-width="5" stroke-linecap="round" />
                            <path d="M24 137 L30 138" stroke="#1d1d1f" stroke-width="5" stroke-linecap="round" />
                            <!-- gouttes d'eau -->
                            <path d="M45 124 c-1.6 2.6 -1.6 4 0 4.4 c1.6 -0.4 1.6 -1.8 0 -4.4 Z" fill="#9fd3f5" />
                            <path d="M50 134 c-1.3 2.1 -1.3 3.3 0 3.6 c1.3 -0.3 1.3 -1.5 0 -3.6 Z" fill="#9fd3f5" />
                            <path d="M8 142 c-1.3 2.1 -1.3 3.3 0 3.6 c1.3 -0.3 1.3 -1.5 0 -3.6 Z" fill="#9fd3f5" />
                        </svg>
                    {/if}
                </div>
                <div class="barre-reseaux hero-reseaux">
                    <a
                        href={club.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook"
                        title="Facebook"
                    >
                        {@render iconeFacebook(28)}
                    </a>
                    <a
                        href={club.youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="YouTube"
                        title="YouTube"
                    >
                        {@render iconeYoutube(24)}
                    </a>
                    <a
                        href={club.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        title="Instagram"
                    >
                        {@render iconeInstagram(28, "hero")}
                    </a>
                </div>
            </div>
        </div>
    </section>

    <section id="activites" class="section">
        <div class="conteneur">
            <div class="entete-section">
                <h2>Activités</h2>
                <a class="bouton plein bouton-adherer" {...lienAdherer}>
                    Adhérer au club
                </a>
            </div>
            <div class="adhesion-contenu">
                {#each adhesion.activites as rangee (rangee.discipline)}
                    <h4 class="rangee-titre">{rangee.discipline}</h4>
                    <div class="activites">
                        {#each rangee.cases as a (a.titre)}
                            <article
                                class="activite"
                                class:activite-logo={"imageLogo" in a}
                            >
                                {#if "image" in a && a.image}
                                    <Photo
                                        class="activite-photo"
                                        nom={a.image}
                                        alt={a.imageAlt ?? ""}
                                        sizes="(max-width: 520px) 92vw, (max-width: 900px) 46vw, 350px"
                                        position={"imagePosition" in a
                                            ? a.imagePosition
                                            : undefined}
                                    />
                                {/if}
                                <div class="activite-legende">
                                    <h5>{a.titre}</h5>
                                    <div class="activite-texte">
                                        <p>{a.texte}</p>
                                    </div>
                                </div>
                            </article>
                        {/each}
                    </div>
                {/each}
            </div>
        </div>
    </section>

    {#if data.actualites && data.actualites.length}
        <section id="actualites" class="section alt">
            <div class="conteneur">
                <div class="entete-section">
                    <h2>Actualités</h2>
                    <a class="bouton plein bouton-adherer" {...lienAdherer}>
                        Adhérer au club
                    </a>
                </div>
                <div class="liste-sorties">
                    {#each data.actualites as a, i (i)}
                        <article class="sortie">
                            <div class="sortie-date">
                                {#if a.dateTexte}<span
                                        class="sortie-jour date-actu"
                                    >
                                        {a.dateTexte}
                                    </span>{/if}
                            </div>
                            <div class="sortie-corps">
                                <h3>{a.titre}</h3>
                                {#if a.texte}<p class="texte-libre">
                                        {a.texte}
                                    </p>{/if}
                                {#if a.lien}<a
                                        class="lien-fleche"
                                        href={a.lien}
                                    >
                                        En savoir plus
                                    </a>{/if}
                            </div>
                        </article>
                    {/each}
                </div>
            </div>
        </section>
    {:else}
        <span id="actualites"></span>
    {/if}

    <section id="adherer" class="section" class:alt={!avecActus}>
        <div class="conteneur">
            <h2>Adhésion</h2>
            <div class="adhesion-grille">
                <div class="carte bloc-adhesion">
                    <h3>Tarif et paiement</h3>
                    <ul class="tarifs">
                        {#each data.tarifs as t (t.libelle)}
                            <li>
                                <strong>
                                    {t.libelle}
                                </strong>{#if t.montant}&nbsp;: {enEuros(
                                        t.montant,
                                    )}{/if}
                                {#if t.detail}<span class="petit">
                                        ({t.detail})
                                    </span>{/if}
                                {#if t.periode}<span class="periode">
                                        {t.periode}
                                    </span>{/if}
                                {#if t.lien && t.lien !== data.lienAdhesion}
                                    <a class="lien-fleche" href={t.lien}>
                                        Adhérer à ce tarif
                                    </a>
                                {/if}
                            </li>
                        {/each}
                    </ul>
                    <p class="note-enfants">{adhesion.enfants}</p>
                    {#if !data.lienAdhesion}
                        <p>{adhesion.reglement}</p>
                    {/if}
                    <h3>Compris dans l’adhésion</h3>
                    <ul class="coches">
                        {#each adhesion.inclus as t (t)}<li>{t}</li>{/each}
                    </ul>
                    {#if data.lienAdhesion}
                        <a class="bouton plein bouton-adherer" {...lienAdherer}>
                            Adhérer au club
                        </a>
                    {:else}
                        <a class="bouton plein" href={club.formulaire}>
                            Remplir le formulaire d’inscription
                        </a>
                    {/if}
                </div>
            </div>
        </div>
    </section>

    <section id="salle" class="section" class:alt={avecActus}>
        <div class="conteneur">
            <div class="entete-section">
                <h2>Lieu et horaires</h2>
                <a class="bouton plein bouton-adherer" {...lienAdherer}>
                    Adhérer au club
                </a>
            </div>
            <div class="salle-grille">
                <div class="salle-infos">
                    <address>
                        {#each salle.adresse as l (l)}<span>{l}</span>{/each}
                    </address>
                    <p><a href="mailto:{club.email}">{club.email}</a></p>
                    <iframe
                        class="carte-plan"
                        title="Plan : gymnase Gaston Richardson, Saint-Pierre"
                        src="https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s-21.339779829817196,55.51650594959113!6i15"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                    ></iframe>
                </div>
                <figure class="creneaux">
                    <img
                        src="/creneaux-800.webp"
                        srcset="/creneaux-800.webp 800w, /creneaux-1500.webp 1500w"
                        sizes="(max-width: 760px) 92vw, 740px"
                        width="2000"
                        height="1240"
                        loading="lazy"
                        alt="Organisation des créneaux. Lundi : 18h30–19h30 escalade adultes, passeport jaune ; 19h30–21h30 escalade adultes, tous niveaux. Mardi : 18h00–19h00 escalade enfants ; 19h00–21h30 escalade adultes, tous niveaux et familles. Jeudi : 18h30–21h30 escalade adultes, passeport jaune. Les sessions de CIP (formation canyon en salle) sont organisées ponctuellement en fonction de la disponibilité des encadrants."
                    />
                    <figcaption class="petit">{salle.remarque}</figcaption>
                </figure>
            </div>
        </div>
    </section>

    {#if afficherCharte}
        <section id="charte" class="section" class:alt={!avecActus}>
            <div class="conteneur etroit">
                <div class="entete-section">
                    <h2>Charte</h2>
                    <a class="bouton plein bouton-adherer" {...lienAdherer}>
                        Adhérer au club
                    </a>
                </div>
                {#each charte.intro as t (t)}<p class="intro">{t}</p>{/each}
                {#each charte.regles as r, i (r.titre)}
                    <div class="regle">
                        <span class="num">
                            {String(i + 1).padStart(2, "0")}
                        </span>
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
    {/if}

    <section
        id="reseaux"
        class="section reseaux"
        class:alt={afficherCharte ? avecActus : !avecActus}
    >
        <div class="conteneur reseaux-in">
            <h2>EV sur les réseaux</h2>
            <div class="actions">
                <a
                    class="bouton bouton-icone"
                    href={club.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {@render iconeFacebook(18)}Facebook
                </a>
                <a
                    class="bouton bouton-icone"
                    href={club.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {@render iconeYoutube(18)}YouTube
                </a>
                <a
                    class="bouton bouton-icone"
                    href={club.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {@render iconeInstagram(18, "section")}Instagram
                </a>
            </div>
        </div>
    </section>

    <section
        id="contact"
        class="section"
        class:alt={afficherCharte ? !avecActus : avecActus}
    >
        <div class="conteneur etroit">
            <h2>Nous écrire</h2>
            {#if form && "envoye" in form && form.envoye}
                <p class="message-ok" role="status">
                    Merci, votre message a bien été envoyé. Nous vous répondrons
                    vite !
                </p>
            {:else if !data.formulaireActif}
                <p class="intro">
                    Écrivez-nous à <a href="mailto:{club.email}">
                        {club.email}
                    </a>.
                </p>
            {:else}
                <p class="intro">Une question? Laissez-nous un message.</p>
                {#if erreur("general")}<p class="message-erreur" role="alert">
                        {erreur("general")}
                    </p>{/if}
                <form
                    method="POST"
                    action="?/contact"
                    class="formulaire"
                    use:enhance={() => {
                        envoiEnCours = true;
                        return async ({ update }) => {
                            await update({ refreshAll: false });
                            envoiEnCours = false;
                        };
                    }}
                >
                    <div class="champ">
                        <label for="nom">Nom *</label>
                        <input
                            id="nom"
                            name="nom"
                            required
                            maxlength="120"
                            autocomplete="name"
                            value={valeur("nom")}
                        />
                        {#if erreur("nom")}<small class="erreur">
                                {erreur("nom")}
                            </small>{/if}
                    </div>
                    <div class="champs-2">
                        <div class="champ">
                            <label for="email">E-mail *</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                maxlength="200"
                                autocomplete="email"
                                value={valeur("email")}
                            />
                            {#if erreur("email")}<small class="erreur">
                                    {erreur("email")}
                                </small>{/if}
                        </div>
                        <div class="champ">
                            <label for="telephone">Téléphone</label>
                            <input
                                id="telephone"
                                name="telephone"
                                type="tel"
                                maxlength="40"
                                autocomplete="tel"
                                value={valeur("telephone")}
                            />
                        </div>
                    </div>
                    <div class="champ">
                        <label for="sujet">Sujet *</label>
                        <select id="sujet" name="sujet" required>
                            {#each data.sujets as s (s)}
                                <option
                                    value={s}
                                    selected={valeur("sujet") === s}
                                >
                                    {s}
                                </option>
                            {/each}
                        </select>
                        {#if erreur("sujet")}<small class="erreur">
                                {erreur("sujet")}
                            </small>{/if}
                    </div>
                    <div class="champ">
                        <label for="message">Message *</label>
                        <textarea
                            id="message"
                            name="message"
                            rows="5"
                            required
                            maxlength="3000">{valeur("message")}</textarea
                        >
                        {#if erreur("message")}<small class="erreur">
                                {erreur("message")}
                            </small>{/if}
                    </div>
                    <div class="piege" aria-hidden="true">
                        <label for="site_web">Ne pas remplir</label>
                        <input
                            id="site_web"
                            name="site_web"
                            tabindex="-1"
                            autocomplete="off"
                        />
                    </div>
                    <button
                        class="bouton plein"
                        type="submit"
                        disabled={envoiEnCours}
                    >
                        {envoiEnCours ? "Envoi…" : "Envoyer"}
                    </button>
                </form>
            {/if}
        </div>
    </section>
</main>

<footer>
    <div class="conteneur pied">
        <p>
            © {annee}
            {club.nom} ·
            <a href={club.facebook}>Facebook</a> ·
            <a href={club.instagram}>Instagram</a> ·
            <a href={club.youtube}>YouTube</a>
        </p>
    </div>
</footer>
