<script lang="ts">
    import { enhance } from "$app/forms";
    let filtrePersonne = $state("");
    let envoiRelance = $state(false);
    import CocherMateriel from "#lib/CocherMateriel.svelte";
    import type { PageProps } from "./$types";
    import { page } from "$app/state";

    let { data, form }: PageProps = $props();

    const dateCourte = (iso: string) => {
        const [a, m, j] = iso.split("-");
        return a && m && j ? `${j}/${m}/${a}` : iso;
    };
</script>

<svelte:head>
    <title>Gérer les sorties matériel{data.typeChoisi ? ` ${data.typeChoisi}` : ""} · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Gérer les sorties matériel</h1>

        <!-- 2. Gérer les sorties matériel (onglet « Matériel sorti ») -->
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h3>Gérer les sorties matériel{data.typeChoisi ? ` ${data.typeChoisi}` : ""}</h3>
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
                                                : `?type=${data.typeChoisi}&vue=sortir&evenement=${encodeURIComponent(o.cle)}`}>Sortir du matériel</a
                                        >
                                        {#if o.nombre > 0}
                                            <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=rentrer&sortie={encodeURIComponent(o.cle)}">Rentrer du matériel</a>
                                            <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(o.cle)}">Assigner</a>
                                        {/if}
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
                <a class="bo-retour-etat" href="?type={data.typeChoisi}"><span aria-hidden="true">←</span> État du matériel</a>
                <h4 class="bo-vue-titre">Assigner du matériel</h4>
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
                        <!-- Sortie choisie depuis sa carte : on n'affiche qu'elle -->
                        <div class="bo-sortie-choisie">
                            <strong>{data.aAssigner.evenement || data.aAssigner.cle}</strong>
                            <span class="petit">{data.aAssigner.date}{data.aAssigner.libre ? " · sans événement" : ""} · {data.aAssigner.nombre} pièce{data.aAssigner.nombre > 1 ? "s" : ""} dehors</span>
                        </div>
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
                                        href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(data.aAssigner.cle)}&pour={encodeURIComponent(p.email)}"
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
                        {#if a.assignations.length}
                            <div class="bo-assignations">
                                <p class="cm-demandes-titre">Assigné</p>
                                <ul>
                                    {#each [...new Set(a.assignations.map((x) => x.nom))] as nom (nom)}
                                        <li>
                                            <strong>{nom}</strong> :
                                            {a.assignations
                                                .filter((x) => x.nom === nom)
                                                .map((x) => (x.nombre ? `${x.piece} ×${x.nombre}` : x.piece))
                                                .join(", ")}
                                        </li>
                                    {/each}
                                </ul>
                                {#if data.personne}
                                    {@const pe = data.personne}
                                    <!-- Demande de retour par e-mail : ce que la personne a encore de cette sortie -->
                                    {@const aRendre = a.assignations
                                        .filter((x) => x.email === pe.email)
                                        .flatMap((x) => {
                                            const n = Math.min(x.nombre, a.quantitesDehors[x.piece] ?? 0);
                                            return x.nombre ? (n ? [`${x.piece} ×${n}`] : []) : a.dehors.includes(x.piece) ? [x.piece] : [];
                                        })}
                                    {@const relance = form?.relance?.email === pe.email ? form.relance : null}
                                    {#if aRendre.length}
                                    <form
                                        class="bo-relance"
                                        method="POST"
                                        action="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(a.cle)}&pour={encodeURIComponent(pe.email)}&/relancer"
                                        use:enhance={({ cancel }) => {
                                            if (!confirm(`Envoyer un e-mail à ${pe.nom} pour demander le retour de : ${aRendre.join(", ")} ?`)) return cancel();
                                            envoiRelance = true;
                                            return async ({ update }) => {
                                                await update({ reset: false });
                                                envoiRelance = false;
                                            };
                                        }}
                                    >
                                        <input type="hidden" name="activite" value={data.typeChoisi} />
                                        <input type="hidden" name="cle" value={a.cle} />
                                        <input type="hidden" name="pour" value={pe.email} />
                                        <button type="submit" class="bouton bo-petit-bouton" disabled={envoiRelance}>
                                            {envoiRelance ? "Envoi…" : "Envoyer un email pour demander le retour du matériel"}
                                        </button>
                                        {#if relance && "ok" in relance}
                                            <span class="bo-ok" role="status">E-mail envoyé à {pe.nom}.</span>
                                        {:else if relance && "erreur" in relance}
                                            <span class="bo-erreur" role="alert">{relance.erreur}</span>
                                        {/if}
                                    </form>
                                    {/if}
                                {/if}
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
            {:else if data.typeChoisi && data.vue === "rentrer"}
                <a class="bo-retour-etat" href="?type={data.typeChoisi}"><span aria-hidden="true">←</span> État du matériel</a>
                <h4 class="bo-vue-titre">Rentrer du matériel</h4>
                {#if !data.etat}
                    <p class="bo-bientot">L’état du matériel est momentanément indisponible.</p>
                {:else if page.url.searchParams.get("sortie") && !data.aRentrer}
                    {@const cleVide = page.url.searchParams.get("sortie") ?? ""}
                    {@const ev = (data.evenements ?? []).find((e) => e.cle === cleVide)}
                    {#if ev}
                        <div class="bo-sortie-choisie">
                            <strong>{ev.nom || ev.lieu}</strong>
                            <span class="petit">{dateCourte(ev.date)} · aucun matériel sorti</span>
                        </div>
                    {/if}
                    <p class="bo-bientot">Aucun matériel n’est sorti pour cet événement : il n’y a rien à rentrer.</p>
                    <p>
                        <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=sortir&evenement={encodeURIComponent(cleVide)}">Sortir du matériel</a>
                    </p>
                {:else if data.etat.ouvertes.length === 0}
                    <p class="bo-bientot">Tout le matériel est rentré.</p>
                {:else}
                    {#if data.aRentrer}
                        <!-- Sortie choisie depuis sa carte : on n'affiche qu'elle -->
                        <div class="bo-sortie-choisie">
                            <strong>{data.aRentrer.evenement || data.aRentrer.cle}</strong>
                            <span class="petit">{data.aRentrer.date}{data.aRentrer.libre ? " · sans événement" : ""} · {data.aRentrer.nombre} pièce{data.aRentrer.nombre > 1 ? "s" : ""} dehors</span>
                        </div>
                    {:else}
                    <ul class="bo-liste-sorties" aria-label="Sorties en cours">
                        {#each data.etat.ouvertes as o (o.cle)}
                            <li>
                                <a
                                    href="?type={data.typeChoisi}&vue=rentrer&sortie={encodeURIComponent(o.cle)}"
                                >
                                    <strong>{o.evenement || o.cle}</strong>
                                    <span class="petit">{o.date}{o.libre ? " · sans événement" : ""} · {o.nombre} pièce{o.nombre > 1 ? "s" : ""} dehors</span>
                                </a>
                            </li>
                        {/each}
                    </ul>
                    {/if}
                    {#if data.aRentrer}
                        {@const r = data.aRentrer}
                        {#key r.cle}
                            <p class="bo-rentrer-aide">
                                Cochez chaque pièce que vous avez bien rentrée, puis validez. Ce qui reste décoché reste dehors.
                            </p>
                            <CocherMateriel
                                cle={r.cle}
                                inventaire={data.etat.inventaire
                                    .map((g) => ({
                                        ...g,
                                        pieces: g.pieces.filter((p) =>
                                            g.quantites ? (r.quantitesDehors[p.id] ?? 0) > 0 : r.dehors.includes(p.id),
                                        ),
                                    }))
                                    .filter((g) => g.pieces.length)}
                                coches={[]}
                                quantites={{}}
                                max={r.quantitesDehors}
                                ailleurs={{}}
                                demandes={[]}
                                boutonTexte="Valider le retour"
                                toujoursActif
                                action="?type={data.typeChoisi}&vue=rentrer&sortie={encodeURIComponent(r.cle)}&/rentrer"
                                resultat={form?.sortie ?? null}
                            >
                                {#snippet champs()}
                                    <input type="hidden" name="activite" value={data.typeChoisi} />
                                {/snippet}
                            </CocherMateriel>
                        {/key}
                    {/if}
                {/if}
            {:else}
            {#if data.typeChoisi}
                <!-- Matériel lié à un événement, ou sorti sans événement -->
                <a class="bo-retour-etat" href="?type={data.typeChoisi}"><span aria-hidden="true">←</span> État du matériel</a>
                <h4 class="bo-vue-titre">{data.libre ? "Sortir du matériel sans événement" : "Sortir du matériel"}</h4>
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
                        <div class="bo-sortie-choisie">
                            <strong>{data.libreChoisie.motif}</strong>
                            <span class="petit">sans événement</span>
                        </div>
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
                                demandes={[]}
                                nouvelle={!lc.cle}
                                action="?type={data.typeChoisi}&mode=libre&sortie={lc.cle || 'nouvelle'}&/sortir"
                                resultat={form?.sortie ?? null}
                            >
                                {#snippet champs()}
                                    <input type="hidden" name="libre" value="1" />
                                    <input type="hidden" name="activite" value={data.typeChoisi} />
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
                    <div class="bo-sortie-choisie">
                        <strong>{data.choisi.nom || data.choisi.lieu}</strong>
                        <span class="petit">{dateCourte(data.choisi.date)}{data.choisi.lieu && data.choisi.nom ? ` · ${data.choisi.lieu}` : ""}</span>
                    </div>
                {:else}
                    <p class="bo-bientot">Choisissez une sortie dans « État du matériel » et touchez « Sortir du matériel ».</p>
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
                            demandes={data.cocher.demandes}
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
