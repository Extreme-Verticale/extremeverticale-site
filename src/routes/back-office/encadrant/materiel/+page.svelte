<script lang="ts">
    import { enhance } from "$app/forms";
    let filtrePersonne = $state("");
    let envoiRelance = $state(""); // e-mail de la personne à qui la demande part
    import CocherMateriel from "#lib/CocherMateriel.svelte";
    import type { PageProps } from "./$types";
    import { page } from "$app/state";

    let { data, form }: PageProps = $props();

    // Après « Assigner à … » (?assigne=1) : on repart de zéro, sans personne choisie ni recherche.
    $effect(() => {
        if (page.url.searchParams.has("assigne")) filtrePersonne = "";
    });

    // Nom de la sortie choisie, pour le titre « Gérer le matériel - … ».
    const nomSortie = $derived(
        data.vue === "assigner"
            ? data.aAssigner?.evenement || data.aAssigner?.cle || ""
            : data.choisi
              ? data.choisi.nom || data.choisi.lieu
              : data.libreChoisie?.cle
                ? data.libreChoisie.motif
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
{#snippet actionsSortie(cle: string, libre: boolean, dehors: boolean)}
    {@const c = encodeURIComponent(cle)}
    {@const base = `?type=${data.typeChoisi}`}
    <div class="bo-actions-sortie" role="navigation" aria-label="Gérer le matériel de la sortie">
        <a
            aria-current={data.vue === "sortir" ? "page" : undefined}
            href={libre ? `${base}&vue=sortir&mode=libre&sortie=${c}` : `${base}&vue=sortir&evenement=${c}`}>Sortir / rentrer du matériel</a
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
                        Sortir du matériel{data.libre ? " sans événement" : ""}
                    {/if}
                </h3>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant"
                    ><span aria-hidden="true">←</span> Mon espace encadrant</a
                >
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
                            libre: o.libre,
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
                                libre: false,
                                nombre: 0,
                                sortiPar: "",
                                misAJour: "",
                            })),
                    ].sort((x, y) => x.tri.localeCompare(y.tri))}
                    <h4 class="bo-vue-titre">Sorties en cours</h4>
                    {#if sorties.length === 0}
                        <p class="bo-bientot">Aucune sortie pour l’instant.</p>
                    {:else}
                        <ul class="bo-ouvertes">
                            {#each sorties as o (o.cle)}
                                <li class:bo-sortie-vide={o.nombre === 0}>
                                    <div>
                                        <strong>{o.titre}</strong>
                                        <span class="petit"
                                            >{o.date}{o.lieu ? ` · ${o.lieu}` : ""}{o.libre ? " · sans événement" : ""} · {o.nombre
                                                ? `${o.nombre} pièce${o.nombre > 1 ? "s" : ""} dehors`
                                                : "aucun matériel sorti"}</span
                                        >
                                        {#if o.sortiPar}<span class="petit bo-ouverte-par">Sorti par {o.sortiPar}</span>{/if}
                                    </div>
                                    <div class="bo-ouverte-actions">
                                        <a
                                            class="bouton bo-petit-bouton"
                                            href={o.libre
                                                ? `?type=${data.typeChoisi}&vue=sortir&mode=libre&sortie=${encodeURIComponent(o.cle)}`
                                                : `?type=${data.typeChoisi}&vue=sortir&evenement=${encodeURIComponent(o.cle)}`}>Gérer le matériel</a
                                        >
                                    </div>
                                </li>
                            {/each}
                        </ul>
                    {/if}
                    <p class="bo-sortir-libre">
                        <a class="bouton plein bo-bouton-libre" href="?type={data.typeChoisi}&vue=sortir&mode=libre&sortie=nouvelle">Sortir du matériel sans événement</a>
                    </p>

                    <h4 class="bo-vue-titre">Inventaire</h4>
                    {#each data.etat.inventaire as g (g.categorie)}
                        <div class="bo-etat-groupe">
                            <p class="bo-etat-cat">{g.categorie}</p>
                            <div class="bo-etat-pieces">
                                {#each g.pieces as p (p.id)}
                                    {#if g.quantites}
                                        {@const n = data.etat.dehorsSansNumero[p.id] ?? 0}
                                        <span class="bo-etat-piece" class:dehors={n > 0}>{p.etiquette}{n ? ` · ${n} dehors` : ""}</span>
                                    {:else}
                                        {@const ou = data.etat.ouLes[p.id]}
                                        <span class="bo-etat-piece" class:dehors={!!ou} title={ou ? `Sorti : ${ou.libelle}` : "Disponible"}>
                                            <span class="bo-etat-num">{p.etiquette}</span>{#if ou}<span class="bo-etat-ou"
                                                    >{#if ou.prenom}<small>{ou.prenom}</small>{/if}<small>{ou.titre}</small>{#if ou.qui}<small>pour {ou.qui}</small>{/if}{#if ou.aussi}<small><strong>aussi : {ou.aussi}</strong></small>{/if}</span
                                                >{/if}
                                        </span>
                                    {/if}
                                {/each}
                            </div>
                        </div>
                    {/each}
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
                        {@render actionsSortie(data.aAssigner.cle, data.aAssigner.libre, true)}
                    {:else}
                    <ul class="bo-liste-sorties" aria-label="Sorties en cours">
                        {#each data.etat.ouvertes as o (o.cle)}
                            <li>
                                <a
                                    href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(o.cle)}"
                                >
                                    <strong>{o.evenement || o.cle}</strong>
                                    <span class="petit">{o.date}{o.libre ? " · sans événement" : ""} · {o.nombre} pièce{o.nombre > 1 ? "s" : ""} dehors</span>
                                </a>
                            </li>
                        {/each}
                    </ul>
                    {/if}
                    {#if data.aAssigner}
                        {@const inscrits = data.personnes.filter((p) => p.inscrit)}
                        <!-- Inscrits de la sortie ; sortie sans événement : tous les membres (avec un filtre par nom) -->
                        {@const tous = inscrits.length ? inscrits : data.personnes}
                        {@const visibles = filtrePersonne.trim()
                            ? tous.filter((p) =>
                                  p.nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(
                                      filtrePersonne.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(),
                                  ),
                              )
                            : tous}
                        <p class="bo-liste-personnes-titre">Personne</p>
                        {#if !inscrits.length && tous.length > 8}
                            <input
                                class="bo-filtre-personne"
                                type="search"
                                placeholder="Rechercher un nom…"
                                aria-label="Rechercher un nom"
                                bind:value={filtrePersonne}
                            />
                        {/if}
                        <ul class="bo-liste-personnes" aria-label={inscrits.length ? "Personnes inscrites" : "Membres"}>
                            {#each visibles as p (p.email)}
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
                            {:else}
                                <li class="petit">Aucun nom ne correspond.</li>
                            {/each}
                        </ul>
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
                                            return x.nombre ? (n ? [`${x.piece} ×${n}`] : []) : a.dehors.includes(x.piece) ? [x.piece] : [];
                                        })}
                                        {@const relance = form?.relance?.email === email ? form.relance : null}
                                        <li>
                                            <span class="bo-assigne-qui">
                                                <strong>{nom}</strong> :
                                                {siennes.map((x) => (x.nombre ? `${x.piece} ×${x.nombre}` : x.piece)).join(", ")}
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
                                                        <span class="bo-ok" role="status">E-mail envoyé.</span>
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
                                            pieces: g.pieces.filter((p) =>
                                                g.quantites ? (a.quantitesDehors[p.id] ?? 0) > 0 : a.dehors.includes(p.id),
                                            ),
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
                <!-- Matériel lié à un événement, ou sorti sans événement -->
            {/if}

            {#if data.autorises.length === 0}
                <!-- message ci-dessus -->
            {:else if data.libre}
                {#if data.libres === null}
                    <p class="bo-bientot">Le suivi du matériel est momentanément indisponible.</p>
                {:else}
                    {#if !data.libreChoisie}
                        <p class="bo-bientot">
                            Choisissez une sortie dans « État du matériel », ou
                            <a href="?type={data.typeChoisi}&vue=sortir&mode=libre&sortie=nouvelle">créez une sortie sans événement</a>.
                        </p>
                    {:else if data.libreChoisie.cle}
                        {@render actionsSortie(
                            data.libreChoisie.cle,
                            true,
                            !!data.cocherLibre && (data.cocherLibre.coches.length > 0 || Object.values(data.cocherLibre.quantites).some((n) => n > 0)),
                        )}
                    {/if}

                    {#if data.libreChoisie && data.cocherLibre}
                        {@const lc = data.libreChoisie}
                        {#key lc.cle}
                            <CocherMateriel
                                cle={lc.cle}
                                inventaire={data.cocherLibre.inventaire}
                                coches={data.cocherLibre.coches}
                                quantites={data.cocherLibre.quantites}
                                ailleurs={data.cocherLibre.ailleurs}
                                assignes={data.cocherLibre.assignes}
                                demandes={[]}
                                nouvelle={!lc.cle}
                                mouvements={!!lc.cle}
                                action="?type={data.typeChoisi}&mode=libre&sortie={lc.cle || 'nouvelle'}&/sortir"
                                resultat={form?.sortie ?? null}
                            >
                                {#snippet champs()}
                                    <input type="hidden" name="libre" value="1" />
                                    <input type="hidden" name="activite" value={data.typeChoisi} />
                                    {#if !lc.cle}
                                    <!-- Nouvelle sortie seulement : ensuite, la date et le nom ne changent plus ici -->
                                    <div class="bo-libre-champs">
                                        <label class="bo-champ">
                                            <span>Date</span>
                                            <input type="date" name="date" value={lc.date} required />
                                        </label>
                                        <label class="bo-champ bo-libre-motif">
                                            <span>Nom de la sortie</span>
                                            <input
                                                type="text"
                                                name="motif"
                                                value={lc.motif}
                                                maxlength="120"
                                                placeholder="Ex. : entraînement, prêt à un club, réparation…"
                                                required
                                            />
                                        </label>
                                    </div>
                                    {/if}
                                {/snippet}
                            </CocherMateriel>
                        {/key}
                    {:else if data.libreChoisie}
                        <p class="bo-bientot">L’inventaire du matériel est momentanément indisponible.</p>
                    {/if}
                {/if}
            {:else if !data.typeChoisi}
                <p class="bo-bientot">Choisissez « Canyon » ou « Escalade » pour sortir du matériel.</p>
            {:else if data.evenements === null}
                <p class="bo-bientot">La liste des événements est momentanément indisponible.</p>
            {:else if data.evenements.length === 0}
                <p class="bo-bientot">
                    Aucun événement {data.typeChoisi === "canyon" ? "canyon" : "escalade"} avec inscription ces 14
                    derniers jours ni à venir.
                </p>
            {:else}
                {#if data.choisi}
                    {#if data.typeChoisi}
                        {@render actionsSortie(
                            data.choisi.cle,
                            false,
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
