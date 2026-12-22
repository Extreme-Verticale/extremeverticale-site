<script lang="ts">
    import { enhance } from "$app/forms";
    // Mouvements : pièce touchée dans l'inventaire, recherche, nombre de lignes affichées.
    let pieceChoisie = $state("");
    let rechercheMouvement = $state("");
    let lignesVisibles = $state(30);
    let tableauMouvements: HTMLElement | undefined = $state();
    let relanceMouvement = $state(""); // « S-004|e-mail » : dernière demande envoyée depuis les mouvements
    let envoiRelance = $state(""); // e-mail de la personne à qui la demande part
    import CocherMateriel from "#lib/CocherMateriel.svelte";
    import type { PageProps } from "./$types";
    import { page } from "$app/state";
    import { abregerNoms } from "#lib/noms.ts";
    import { avecNombre, lireCorde } from "#lib/cordes.ts";

    let { data, form }: PageProps = $props();


    // Canyon ↔ escalade : le tableau des mouvements repart de zéro.
    $effect(() => {
        void data.typeChoisi;
        pieceChoisie = "";
        rechercheMouvement = "";
        lignesVisibles = 30;
    });
    const sansAccent = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const mouvementsFiltres = $derived.by(() => {
        const mots = sansAccent(rechercheMouvement).split(/\s+/).filter(Boolean);
        return (data.mouvements ?? []).filter((m) => {
            if (pieceChoisie && m.piece !== pieceChoisie) return false;
            const texte = sansAccent(`${m.materiel} ${m.sens === "Retour" ? "Rentré retour" : "Sorti sortie"} ${m.date} ${m.sortie} ${m.par} ${m.assignes.map((a) => a.nom).join(" ")}`);
            return mots.every((mot) => texte.includes(mot));
        });
    });
    const voirPiece = (id: string) => {
        pieceChoisie = pieceChoisie === id ? "" : id;
        rechercheMouvement = "";
        lignesVisibles = 30;
        if (pieceChoisie) tableauMouvements?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    // Nom de la sortie choisie, pour le titre « Gérer le matériel - … ».
    const nomSortie = $derived(
        data.vue === "assigner"
            ? data.aAssigner?.evenement || data.aAssigner?.cle || ""
            : data.choisi
              ? data.choisi.nom || data.choisi.lieu
              : "",
    );

    const dateCourte = (iso: string) => {
        const [a, m, j] = iso.split("-");
        return a && m && j ? `${j}/${m}/${a}` : iso;
    };
</script>

<svelte:head>
    <title>Gérer les sorties matériel{data.typeChoisi ? ` ${data.typeChoisi}` : ""} · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- Les actions d'une sortie, sous son titre ; « Assigner » seulement si du matériel est dehors -->
{#snippet actionsSortie(cle: string, dehors: boolean)}
    {@const c = encodeURIComponent(cle)}
    {@const base = `?type=${data.typeChoisi}`}
    <div class="bo-actions-sortie" role="navigation" aria-label="Gérer le matériel de la sortie">
        <a
            aria-current={data.vue === "sortir" ? "page" : undefined}
            href="{base}&vue=sortir&evenement={c}">Sortir / rentrer du matériel</a
        >
        {#if dehors}
            <a aria-current={data.vue === "assigner" ? "page" : undefined} href="{base}&vue=assigner&sortie={c}">Assigner le matériel</a>
        {/if}
    </div>
{/snippet}

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Gérer les sorties matériel</h1>

        <!-- 2. Gérer les sorties matériel (onglet « Matériel sorti ») -->
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <!-- Une seule ligne : le titre de la vue (la sortie choisie), et le retour à droite -->
                <h3>
                    {#if !data.typeChoisi || data.vue === "etat"}
                        Gérer les sorties matériel{data.typeChoisi ? ` ${data.typeChoisi}` : ""}
                    {:else if nomSortie}
                        Gérer le matériel - <span class="bo-vue-sortie">{nomSortie}</span>
                    {:else if data.vue === "assigner"}
                        Assigner du matériel
                    {:else}
                        Sortir du matériel
                    {/if}
                </h3>
                {#if data.typeChoisi && data.vue !== "etat"}
                    <!-- Dans une sortie : retour à la liste des sorties de la même activité -->
                    <a class="bouton bo-petit-bouton bo-lien-archives" href="?type={data.typeChoisi}"
                        ><span aria-hidden="true">←</span> Retour gestion du matériel {data.typeChoisi}</a
                    >
                {/if}
            </div>
            <!-- Canyon ou escalade : la sortie de matériel se fait différemment selon l'activité -->
            {#if data.autorises.length === 0}
                <p class="bo-bientot">
                    Seuls les encadrants canyon et les encadrants escalade peuvent sortir du matériel.
                </p>
            {:else if !data.typeChoisi}
            <!-- Arrivée sans activité choisie (lien direct) : choix canyon / escalade -->
            <div class="bo-choix-type" role="group" aria-label="Type d’activité">
                {#if data.autorises.includes("canyon")}
                <a
                    class="bo-type-bouton"
                    class:actif={data.typeChoisi === "canyon"}
                    aria-current={data.typeChoisi === "canyon" ? "page" : undefined}
                    data-type="canyon"
                    href="?type=canyon">Canyon</a
                >
                {/if}
                {#if data.autorises.includes("escalade")}
                <a
                    class="bo-type-bouton"
                    class:actif={data.typeChoisi === "escalade"}
                    aria-current={data.typeChoisi === "escalade" ? "page" : undefined}
                    data-type="escalade"
                    href="?type=escalade">Escalade</a
                >
                {/if}
            </div>
            {/if}

            {#if data.typeChoisi && data.vue === "etat"}
                <!-- État du matériel : rien n'est créé tant qu'on ne choisit pas une action -->
                {#if !data.etat}
                    <p class="bo-bientot">L’état du matériel est momentanément indisponible.</p>
                {:else}
                    <!-- Une seule liste : sorties avec du matériel dehors et événements où rien n'est encore sorti, par date -->
                    {@const versIso = (d: string) => {
                        const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
                        return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : d;
                    }}
                    {@const ouvertesCles = new Set(data.etat.ouvertes.map((o) => o.cle))}
                    {@const sorties = [
                        ...data.etat.ouvertes.map((o) => ({
                            cle: o.cle,
                            titre: o.evenement || o.cle,
                            date: o.date,
                            tri: versIso(o.date),
                            lieu: "",
                            nombre: o.nombre,
                            sortiPar: o.sortiPar,
                            misAJour: o.misAJour,
                        })),
                        ...(data.evenements ?? [])
                            .filter((ev) => !ouvertesCles.has(ev.cle))
                            .map((ev) => ({
                                cle: ev.cle,
                                titre: ev.nom || ev.lieu,
                                date: dateCourte(ev.date),
                                tri: ev.date,
                                lieu: ev.nom ? ev.lieu : "",
                                nombre: 0,
                                sortiPar: "",
                                misAJour: "",
                            })),
                    ].sort((x, y) => x.tri.localeCompare(y.tri))}
                    <h4 class="bo-vue-titre">Événements en cours</h4>
                    {#if sorties.length === 0}
                        <p class="bo-bientot">
                            Aucune sortie pour l’instant&nbsp;:
                            <a href="/back-office/encadrant/evenement">créez d’abord un événement</a>, puis gérez son matériel ici.
                        </p>
                    {:else}
                        <ul class="bo-ouvertes">
                            {#each sorties as o (o.cle)}
                                <li class:bo-sortie-vide={o.nombre === 0}>
                                    <div>
                                        <strong>{o.titre}</strong>
                                        <span class="petit"
                                            >{o.date}{o.lieu ? ` · ${o.lieu}` : ""} · {o.nombre
                                                ? `${o.nombre} pièce${o.nombre > 1 ? "s" : ""} dehors`
                                                : "aucun matériel sorti"}</span
                                        >
                                        {#if o.sortiPar}<span class="petit bo-ouverte-par">Sorti par {o.sortiPar}</span>{/if}
                                    </div>
                                    <div class="bo-ouverte-actions">
                                        <a
                                            class="bouton bo-petit-bouton"
                                            href="?type={data.typeChoisi}&vue=sortir&evenement={encodeURIComponent(o.cle)}">Gérer le matériel</a
                                        >
                                    </div>
                                </li>
                            {/each}
                        </ul>
                    {/if}

                    <h4 class="bo-vue-titre">Inventaire</h4>
                    <p class="bo-rentrer-aide">Touchez une pièce pour voir ses mouvements.</p>
                    {#each data.etat.inventaire as g (g.categorie)}
                        <div class="bo-etat-groupe">
                            <p class="bo-etat-cat">{g.categorie}</p>
                            <div class="bo-etat-pieces">
                                {#each g.pieces as p (p.id)}
                                    {#if g.quantites}
                                        {@const n = data.etat.dehorsSansNumero[p.id] ?? 0}
                                        <!-- Cordes : une étiquette par corde dehors ; autre matériel sans numéro : le nombre dehors -->
                                        {#each data.cordes.filter((c) => c.base === p.id) as c, i (i)}
                                            <button type="button" class="bo-etat-piece dehors" aria-pressed={pieceChoisie === p.id} onclick={() => voirPiece(p.id)}>
                                                <span class="bo-etat-num">{p.etiquette}{c.taille ? ` ${c.taille} m` : ""}</span><span class="bo-etat-ou"
                                                    ><small>{c.titre}</small>{#if c.par}<small>sortie par {abregerNoms(c.par)}</small>{/if}<small
                                                        >{#if c.assigne}<strong>assignée à {abregerNoms(c.assigne)}</strong>{:else}non assignée{/if}</small
                                                    ></span
                                                >
                                            </button>
                                        {:else}
                                        <button type="button" class="bo-etat-piece" class:dehors={n > 0} aria-pressed={pieceChoisie === p.id} onclick={() => voirPiece(p.id)}>{p.etiquette}{n ? ` · ${n} dehors` : ""}</button>
                                        {/each}
                                    {:else}
                                        {@const ou = data.etat.ouLes[p.id]}
                                        <button type="button" class="bo-etat-piece" class:dehors={!!ou} title={ou ? `Sorti : ${ou.libelle}` : "Disponible"} aria-pressed={pieceChoisie === p.id} onclick={() => voirPiece(p.id)}>
                                            <span class="bo-etat-num">{p.etiquette}</span>{#if ou}<span class="bo-etat-ou"
                                                    >{#if ou.prenom}<small>{ou.prenom}</small>{/if}<small>{ou.titre}</small>{#if ou.qui}<small>pour {ou.qui}</small>{/if}{#if ou.aussi}<small><strong>aussi : {ou.aussi}</strong></small>{/if}</span
                                                >{/if}
                                        </button>
                                    {/if}
                                {/each}
                            </div>
                        </div>
                    {/each}

                    <!-- Mouvements de chaque pièce (onglet « Journal matériel »), les plus récents d'abord -->
                    <div class="bo-mouvements" bind:this={tableauMouvements}>
                        <h4 class="bo-vue-titre">Mouvements{#if pieceChoisie}{" - "}<span class="bo-vue-sortie">{pieceChoisie}</span>{/if}</h4>
                        {#if data.mouvements === null}
                            <p class="bo-bientot">Les mouvements sont momentanément indisponibles.</p>
                        {:else if data.mouvements.length === 0}
                            <p class="bo-bientot">Aucun mouvement enregistré pour l’instant.</p>
                        {:else}
                            <div class="bo-mouvements-filtres">
                                <input
                                    type="search"
                                    placeholder="Rechercher : pièce, sortie, personne, date…"
                                    aria-label="Rechercher un mouvement"
                                    bind:value={rechercheMouvement}
                                />
                                {#if pieceChoisie}
                                    <button type="button" class="bouton bo-petit-bouton" onclick={() => (pieceChoisie = "")}>Voir toutes les pièces</button>
                                {/if}
                            </div>
                            {#if mouvementsFiltres.length === 0}
                                <p class="bo-bientot">{pieceChoisie && !rechercheMouvement ? "Aucun mouvement enregistré pour cette pièce." : "Aucun mouvement ne correspond."}</p>
                            {:else}
                                {#if relanceMouvement && !envoiRelance && form?.relance}
                                    {#if "ok" in form.relance}
                                        <p class="bo-mouvement-message bo-ok" role="status">E-mail envoyé{form.relance.copie ? `, copie à ${form.relance.copie}` : ""}.</p>
                                    {:else}
                                        <p class="bo-mouvement-message bo-erreur" role="alert">{form.relance.erreur}</p>
                                    {/if}
                                {/if}
                                <div class="bo-emprunts-defile">
                                    <table class="bo-emprunts bo-mouvements-table">
                                        <thead>
                                            <tr><th>Matériel</th><th>Mouvement</th><th>Date</th><th>Sortie</th><th>Sorti par</th><th>Assigné à</th></tr>
                                        </thead>
                                        <tbody>
                                            {#each mouvementsFiltres.slice(0, lignesVisibles) as m, i (i)}
                                                <tr>
                                                    <td><strong>{m.materiel}</strong></td>
                                                    <td><span class="bo-sens" class:retour={m.sens === "Retour"}>{m.sens === "Retour" ? "Rentré" : "Sorti"}</span></td>
                                                    <td>{m.date}</td>
                                                    <td class="bo-mouvement-sortie" title={m.sortie}>{m.sortie}</td>
                                                    <td title={m.par}>{abregerNoms(m.par)}</td>
                                                    <td>
                                                        {#each m.assignes as a (a.email)}
                                                            {@const id = `${m.cle}|${a.email}`}
                                                            {@const relance = relanceMouvement === id && form?.relance?.email === a.email ? form.relance : null}
                                                            <div class="bo-mouvement-assigne">
                                                                <span title={a.nom}>{abregerNoms(a.nom)}</span>
                                                                {#if a.relance && a.aRendre.length}
                                                                    <form
                                                                        method="POST"
                                                                        action="?type={data.typeChoisi}&/relancer"
                                                                        use:enhance={({ cancel }) => {
                                                                            if (!confirm(`Envoyer un e-mail à ${a.nom} pour demander le retour de : ${a.aRendre.join(", ")} ?`)) return cancel();
                                                                            envoiRelance = relanceMouvement = id;
                                                                            return async ({ update }) => {
                                                                                await update({ reset: false });
                                                                                envoiRelance = "";
                                                                            };
                                                                        }}
                                                                    >
                                                                        <input type="hidden" name="activite" value={data.typeChoisi} />
                                                                        <input type="hidden" name="cle" value={m.cle} />
                                                                        <input type="hidden" name="pour" value={a.email} />
                                                                        <button
                                                                            type="submit"
                                                                            class="bouton bo-petit-bouton"
                                                                            aria-label="Envoyer un email de rappel à {a.nom} pour demander le retour du matériel"
                                                                            disabled={!!envoiRelance}>{envoiRelance === id ? "Envoi…" : relance && "ok" in relance ? "✓ Envoyé" : "Envoyer un email de rappel"}</button
                                                                        >
                                                                    </form>
                                                                {/if}
                                                            </div>
                                                        {:else}
                                                            <span class="petit">{m.dehors ? "Personne" : "—"}</span>
                                                        {/each}
                                                    </td>
                                                </tr>
                                            {/each}
                                        </tbody>
                                    </table>
                                </div>
                                {#if mouvementsFiltres.length > lignesVisibles}
                                    <button type="button" class="bouton bo-petit-bouton bo-mouvements-plus" onclick={() => (lignesVisibles += 50)}
                                        >Voir plus ({mouvementsFiltres.length - lignesVisibles})</button
                                    >
                                {/if}
                            {/if}
                        {/if}
                    </div>
                {/if}
            {:else if data.typeChoisi && data.vue === "assigner"}
                {#if !data.etat}
                    <p class="bo-bientot">L’état du matériel est momentanément indisponible.</p>
                {:else if page.url.searchParams.get("sortie") && !data.aAssigner}
                    {@const cleVide = page.url.searchParams.get("sortie") ?? ""}
                    {@const ev = (data.evenements ?? []).find((e) => e.cle === cleVide)}
                    {#if ev}
                        <div class="bo-sortie-choisie">
                            <strong>{ev.nom || ev.lieu}</strong>
                            <span class="petit">{dateCourte(ev.date)} · aucun matériel sorti</span>
                        </div>
                    {/if}
                    <p class="bo-bientot">Aucun matériel n’est sorti pour cet événement : sortez d’abord du matériel, puis assignez-le.</p>
                    <p>
                        <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=sortir&evenement={encodeURIComponent(cleVide)}">Sortir du matériel</a>
                    </p>
                {:else if data.etat.ouvertes.length === 0}
                    <p class="bo-bientot">Aucun matériel n’est sorti : sortez d’abord du matériel.</p>
                {:else}
                    {#if data.aAssigner}
                        <!-- Sortie choisie depuis sa carte : son nom est dans le titre -->
                        {@render actionsSortie(data.aAssigner.cle, true)}
                    {:else}
                    <ul class="bo-liste-sorties" aria-label="Événements en cours">
                        {#each data.etat.ouvertes as o (o.cle)}
                            <li>
                                <a
                                    href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(o.cle)}"
                                >
                                    <strong>{o.evenement || o.cle}</strong>
                                    <span class="petit">{o.date} · {o.nombre} pièce{o.nombre > 1 ? "s" : ""} dehors</span>
                                </a>
                            </li>
                        {/each}
                    </ul>
                    {/if}
                    {#if data.aAssigner}
                        <!-- Seulement les inscrits de l'événement -->
                        {#if data.personnes === null}
                            <p class="bo-bientot">Les inscriptions sont momentanément indisponibles.</p>
                        {:else if data.personnes.length === 0}
                            <p class="bo-bientot">Personne n’est inscrit à cet événement&nbsp;: le matériel ne peut être assigné à personne.</p>
                        {:else}
                        <p class="bo-liste-personnes-titre">Appuyez sur le nom de la personne pour lui assigner du matériel.</p>
                        <ul class="bo-liste-personnes" aria-label="Personnes inscrites">
                            {#each data.personnes as p (p.email)}
                                <li>
                                    <a
                                        class:choisie={data.personne?.email === p.email}
                                        aria-current={data.personne?.email === p.email ? "true" : undefined}
                                        title={data.personne?.email === p.email ? "Cliquer pour désélectionner" : undefined}
                                        href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(data.aAssigner.cle)}{data.personne?.email === p.email
                                            ? ''
                                            : `&pour=${encodeURIComponent(p.email)}`}"
                                        >{p.nom}</a
                                    >
                                </li>
                            {/each}
                        </ul>
                        {/if}
                    {/if}

                    {#if data.aAssigner}
                        {@const a = data.aAssigner}
                        {#if page.url.searchParams.has("assigne") && !data.personne && !form?.relance}
                            <p class="bo-message-ok" role="status">L’assignation est enregistrée.</p>
                        {/if}
                        {#if a.assignations.length}
                            <div class="bo-assignations">
                                <p class="cm-demandes-titre">Assigné</p>
                                <ul>
                                    {#each [...new Map(a.assignations.map((x) => [x.email, x.nom]))] as [email, nom] (email)}
                                        {@const siennes = a.assignations.filter((x) => x.email === email)}
                                        <!-- Demande de retour par e-mail : ce que la personne a encore de cette sortie -->
                                        {@const aRendre = siennes.flatMap((x) => {
                                            const n = Math.min(x.nombre, a.quantitesDehors[x.piece] ?? 0);
                                            return x.nombre ? (n ? [avecNombre(x.piece, n)] : []) : a.dehors.includes(x.piece) ? [x.piece] : [];
                                        })}
                                        {@const relance = form?.relance?.email === email ? form.relance : null}
                                        <li>
                                            <span class="bo-assigne-qui">
                                                <strong>{nom}</strong> :
                                                {siennes.map((x) => (x.nombre ? avecNombre(x.piece, x.nombre) : x.piece)).join(", ")}
                                            </span>
                                            {#if !data.personne && aRendre.length}
                                                <form
                                                    class="bo-relance"
                                                    method="POST"
                                                    action="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(a.cle)}&/relancer"
                                                    use:enhance={({ cancel }) => {
                                                        if (!confirm(`Envoyer un e-mail à ${nom} pour demander le retour de : ${aRendre.join(", ")} ?`)) return cancel();
                                                        envoiRelance = email;
                                                        return async ({ update }) => {
                                                            await update({ reset: false });
                                                            envoiRelance = "";
                                                        };
                                                    }}
                                                >
                                                    <input type="hidden" name="activite" value={data.typeChoisi} />
                                                    <input type="hidden" name="cle" value={a.cle} />
                                                    <input type="hidden" name="pour" value={email} />
                                                    <button
                                                        type="submit"
                                                        class="bouton bo-petit-bouton"
                                                        aria-label="Envoyer un email à {nom} pour demander le retour du matériel"
                                                        disabled={!!envoiRelance}
                                                    >
                                                        {envoiRelance === email ? "Envoi…" : "Envoyer un email pour demander le retour du matériel"}
                                                    </button>
                                                    {#if relance && "ok" in relance}
                                                        <span class="bo-ok" role="status">E-mail envoyé{relance.copie ? `, copie à ${relance.copie}` : ""}.</span>
                                                    {:else if relance && "erreur" in relance}
                                                        <span class="bo-erreur" role="alert">{relance.erreur}</span>
                                                    {/if}
                                                </form>
                                            {/if}
                                        </li>
                                    {/each}
                                </ul>
                            </div>
                        {/if}
                        {#if data.personne}
                            {@const pe = data.personne}
                            {@const autres = a.assignations.filter((x) => x.email !== pe.email)}
                            {#key a.cle + pe.email}
                                <p class="bo-rentrer-aide">Touchez les pièces données à <strong>{pe.nom}</strong>, puis validez.</p>
                                <CocherMateriel
                                    cle={a.cle}
                                    inventaire={data.etat.inventaire
                                        .map((g) => ({
                                            ...g,
                                            // Sans numéro : une ligne par matériel dehors, et par taille pour les cordes.
                                            pieces: g.quantites
                                                ? g.pieces.flatMap((p) =>
                                                      Object.keys(a.quantitesDehors)
                                                          .filter((k) => lireCorde(k).base === p.id)
                                                          .map((k) => ({ ...p, id: k, etiquette: k })),
                                                  )
                                                : g.pieces.filter((p) => a.dehors.includes(p.id)),
                                        }))
                                        .filter((g) => g.pieces.length)}
                                    coches={a.assignations.filter((x) => x.email === pe.email && !x.nombre).map((x) => x.piece)}
                                    quantites={Object.fromEntries(
                                        a.assignations.filter((x) => x.email === pe.email && x.nombre).map((x) => [x.piece, x.nombre]),
                                    )}
                                    max={Object.fromEntries(
                                        Object.entries(a.quantitesDehors).map(([k, n]) => [
                                            k,
                                            n - autres.filter((x) => x.piece === k).reduce((t, x) => t + x.nombre, 0),
                                        ]),
                                    )}
                                    ailleurs={Object.fromEntries(autres.filter((x) => !x.nombre).map((x) => [x.piece, x.nom]))}
                                    cordesPrises={Object.fromEntries(
                                        Object.keys(a.quantitesDehors).map((k) => [
                                            k,
                                            autres.filter((x) => x.piece === k).flatMap((x) => Array.from({ length: x.nombre }, () => x.nom)),
                                        ]),
                                    )}
                                    lienTailles="?type={data.typeChoisi}&vue=sortir&evenement={encodeURIComponent(a.cle)}"
                                    demandes={[]}
                                    boutonTexte="Assigner à {pe.nom.split(' ')[0]}"
                                    action="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(a.cle)}&pour={encodeURIComponent(pe.email)}&/assigner"
                                    resultat={form?.sortie ?? null}
                                >
                                    {#snippet champs()}
                                        <input type="hidden" name="activite" value={data.typeChoisi} />
                                        <input type="hidden" name="pour" value={pe.email} />
                                    {/snippet}
                                </CocherMateriel>
                            {/key}
                        {/if}
                    {/if}
                {/if}
            {:else}
            {#if data.typeChoisi}
                <!-- Matériel de l'événement choisi -->
            {/if}

            {#if data.autorises.length === 0}
                <!-- message ci-dessus -->
            {:else if !data.typeChoisi}
                <p class="bo-bientot">Choisissez « Canyon » ou « Escalade » pour sortir du matériel.</p>
            {:else if data.evenements === null && !data.choisi}
                <p class="bo-bientot">La liste des événements est momentanément indisponible.</p>
            {:else if data.evenements?.length === 0 && !data.choisi}
                <p class="bo-bientot">
                    Aucun événement {data.typeChoisi === "canyon" ? "canyon" : "escalade"} avec inscription ces 14
                    derniers jours ni à venir.
                </p>
            {:else}
                {#if data.choisi}
                    {#if data.typeChoisi}
                        {@render actionsSortie(
                            data.choisi.cle,
                            !!data.cocher && (data.cocher.coches.length > 0 || Object.values(data.cocher.quantites).some((n) => n > 0)),
                        )}
                    {/if}
                {:else}
                    <p class="bo-bientot">Choisissez une sortie dans « État du matériel » et touchez « Gérer le matériel ».</p>
                {/if}

                {#if data.choisi && data.typeChoisi}
                    <!-- Tout le matériel de la sortie, à cocher d'un geste -->
                    {#if data.cocher}
                        <CocherMateriel
                            cle={data.choisi.cle}
                            inventaire={data.cocher.inventaire}
                            coches={data.cocher.coches}
                            quantites={data.cocher.quantites}
                            ailleurs={data.cocher.ailleurs}
                            assignes={data.cocher.assignes}
                            demandes={data.cocher.demandes}
                            mouvements
                            action="?type={data.typeChoisi}&evenement={encodeURIComponent(data.choisi.cle)}&/sortir"
                            resultat={form?.sortie ?? null}
                        />
                    {:else}
                        <p class="bo-bientot">L’inventaire du matériel est momentanément indisponible.</p>
                    {/if}
                {:else if data.choisi}
                    <p class="bo-bientot">Pas de matériel à sortir pour ce type d’activité.</p>
                {/if}
            {/if}
            {/if}
        </div>
    </div>
</section>
