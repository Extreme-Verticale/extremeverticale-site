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

    const annee = new Date().getFullYear();
    let menuOuvert = $state(false);

    // Agrandissement d'une case de « L'adhésion vous ouvre » (70 % de l'écran).
    type CaseActivite = (typeof adhesion.activites)[number]["cases"][number];
    let fenetre: HTMLDialogElement | undefined = $state();
    let caseOuverte: CaseActivite | null = $state(null);
    function ouvrirCase(c: CaseActivite) {
        caseOuverte = c;
        fenetre?.showModal();
    }
    let envoiEnCours = $state(false);

    const liens = [
        ["#sorties", "Sorties"],
        ["#actualites", "Actualités"],
        ["#adherer", "Adhérer"],
        ["#salle", "Horaires"],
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
    <title>{club.nom} — Escalade et canyonisme à Saint-Pierre</title>
    <meta
        name="description"
        content="Club d’escalade et de canyonisme affilié à la FFME. Salle au gymnase Gaston Richardson, Saint-Pierre."
    />
</svelte:head>

<header class="barre">
    <div class="conteneur barre-in">
        <a href="#haut" class="marque">
            <img src="/logo-ev.png" alt="" width="52" height="38" />{club.nom}
        </a>
        <button
            class="burger"
            aria-expanded={menuOuvert}
            aria-controls="menu"
            onclick={() => (menuOuvert = !menuOuvert)}
        >
            Menu
        </button>
        <nav id="menu" class:ouvert={menuOuvert}>
            {#each liens as [href, label] (href)}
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
                    Club sportif · <a href={club.federation.url}>
                        {club.federation.nom}
                    </a>
                </p>
                <h1>Escalade<br /><span>&amp; canyonisme</span></h1>
                <p class="chapeau">
                    Débutants ou confirmés, venez partager la passion de la
                    verticalité, en salle à Saint-Pierre et sur toute l’île.
                </p>
                <div class="actions">
                    <!-- <a class="bouton plein" href="#sorties">
                        Prochaines sorties
                    </a> -->
                    <a class="bouton bouton plein" href="#adherer">
                        Adhérer au club
                    </a>
                    <a
                        class="bouton bouton-icone"
                        href={club.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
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
                        </svg>Facebook
                    </a>
                    <a
                        class="bouton bouton-icone"
                        href={club.youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <svg
                            viewBox="0 0 28 20"
                            width="24"
                            height="18"
                            aria-hidden="true"
                            focusable="false"
                        >
                            <rect
                                width="28"
                                height="20"
                                rx="5"
                                fill="#FF0000"
                            />
                            <path fill="#fff" d="M11 5.5v9l8-4.5z" />
                        </svg>YouTube
                    </a>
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

    <section id="sorties" class="section">
        <div class="conteneur">
            <h2>Prochaines sorties</h2>
            {#if data.sorties === null}
                <p class="intro">
                    Le programme des sorties est sur le <a
                        href={club.tableauSorties}
                    >
                        tableau des sorties
                    </a>.
                </p>
            {:else if data.sorties.length === 0}
                <p class="intro">
                    Aucune sortie programmée pour le moment. Revenez bientôt !
                </p>
            {:else}
                <div class="liste-sorties">
                    {#each data.sorties as s, i (i)}
                        <article class="sortie">
                            <div class="sortie-date">
                                <span class="sortie-jour">{s.dateTexte}</span>
                                {#if s.heure}<span class="petit">
                                        {s.heure}
                                    </span>{/if}
                            </div>
                            <div class="sortie-corps">
                                <h3>
                                    {#if s.activite}<span class="badge">
                                            {s.activite}
                                        </span>{/if}
                                    {s.lieu}
                                </h3>
                                <p class="sortie-infos">
                                    {#if s.niveau}<span>
                                            Niveau : {s.niveau}
                                        </span>{/if}
                                    {#if s.places}<span>
                                            Places : {s.places}
                                        </span>{/if}
                                    {#if s.encadrant}<span>
                                            Encadrant : {s.encadrant}
                                        </span>{/if}
                                </p>
                                {#if s.description}<p class="texte-libre">
                                        {s.description}
                                    </p>{/if}
                                {#if s.lien}<a
                                        class="lien-fleche"
                                        href={s.lien}
                                    >
                                        S’inscrire
                                    </a>{/if}
                            </div>
                        </article>
                    {/each}
                </div>
            {/if}
        </div>
    </section>

    {#if data.actualites && data.actualites.length}
        <section id="actualites" class="section alt">
            <div class="conteneur">
                <h2>Actualités</h2>
                <div class="liste-sorties">
                    {#each data.actualites as a, i (i)}
                        <article class="sortie" class:avec-photo={a.photo}>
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
                            {#if a.photo}
                                <img
                                    class="miniature"
                                    src={a.photo}
                                    alt=""
                                    loading="lazy"
                                    referrerpolicy="no-referrer"
                                />
                            {/if}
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
            <h2>Adhérer au club</h2>
            <p class="intro">{adhesion.accroche}</p>
            <div class="adhesion-grille">
                <div class="adhesion-contenu">
                    <h3>L’adhésion vous ouvre</h3>
                    {#each adhesion.activites as rangee (rangee.discipline)}
                        <h4 class="rangee-titre">{rangee.discipline}</h4>
                        <div class="activites">
                            {#each rangee.cases as a (a.titre)}
                                <article class="activite">
                                    {#if "image" in a && a.image}
                                        <Photo
                                            class="activite-photo"
                                            nom={a.image}
                                            alt={a.imageAlt ?? ""}
                                            sizes="(max-width: 760px) 92vw, 340px"
                                            position={"imagePosition" in a
                                                ? a.imagePosition
                                                : undefined}
                                        />
                                    {/if}
                                    <h5>
                                        <button
                                            type="button"
                                            class="activite-ouvrir"
                                            aria-haspopup="dialog"
                                            onclick={() => ouvrirCase(a)}
                                        >
                                            {a.titre}
                                        </button>
                                    </h5>
                                    <p>{a.texte}</p>
                                </article>
                            {/each}
                        </div>
                    {/each}
                    <dialog
                        class="zoom"
                        bind:this={fenetre}
                        aria-labelledby="zoom-titre"
                        onclose={() => (caseOuverte = null)}
                        onclick={(e) => {
                            // Clic sur le fond sombre : on ferme.
                            if (e.target === fenetre) fenetre?.close();
                        }}
                    >
                        {#if caseOuverte}
                            <div class="zoom-contenu">
                                {#if "image" in caseOuverte && caseOuverte.image}
                                    <Photo
                                        class="zoom-photo"
                                        nom={caseOuverte.image}
                                        alt={caseOuverte.imageAlt ?? ""}
                                        sizes="(max-width: 760px) 92vw, 70vw"
                                        loading="eager"
                                    />
                                {/if}
                                <div class="zoom-texte">
                                    <h4 id="zoom-titre">{caseOuverte.titre}</h4>
                                    <p>{caseOuverte.texte}</p>
                                </div>
                                <button
                                    type="button"
                                    class="zoom-fermer"
                                    aria-label="Fermer"
                                    onclick={() => fenetre?.close()}
                                >
                                    ×
                                </button>
                            </div>
                        {/if}
                    </dialog>
                </div>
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
                    <p>
                        {data.lienAdhesion
                            ? adhesion.reglementEnLigne
                            : adhesion.reglement}
                    </p>
                    <h3>Compris dans l’adhésion</h3>
                    <ul class="coches">
                        {#each adhesion.inclus as t (t)}<li>{t}</li>{/each}
                    </ul>
                    <p class="petit">{adhesion.nonInclus}</p>
                    {#if data.lienAdhesion}
                        <a class="bouton plein" href={data.lienAdhesion}>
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
        <div class="conteneur deux-col salle-grille">
            <div>
                <h2>Salle et horaires</h2>
                <address>
                    {#each salle.adresse as l (l)}<span>{l}</span>{/each}
                </address>
                <p><a href="mailto:{club.email}">{club.email}</a></p>
            </div>
            <figure class="creneaux">
                <img
                    src="/creneaux.webp"
                    width="2000"
                    height="1240"
                    loading="lazy"
                    alt="Organisation des créneaux. Lundi : 18h30–19h30 escalade adultes, passeport jaune ; 19h30–21h30 escalade adultes, tous niveaux. Mardi : 18h00–19h00 escalade enfants ; 19h00–21h30 escalade adultes, tous niveaux et familles. Jeudi : 18h30–21h30 escalade adultes, passeport jaune. Les sessions de CIP (formation canyon en salle) sont organisées ponctuellement en fonction de la disponibilité des encadrants."
                />
                <figcaption class="petit">{salle.remarque}</figcaption>
            </figure>
        </div>
    </section>

    {#if afficherCharte}
        <section id="charte" class="section" class:alt={!avecActus}>
            <div class="conteneur etroit">
                <h2>Charte</h2>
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
        id="contact"
        class="section"
        class:alt={afficherCharte ? avecActus : !avecActus}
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
            <a href="#contact">Contact</a>
        </p>
    </div>
</footer>
