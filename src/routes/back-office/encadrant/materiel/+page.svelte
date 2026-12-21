<script lang="ts">
    import MaterielParticipants from "#lib/MaterielParticipants.svelte";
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
    <title>Gérer les sorties matériel · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Gérer les sorties matériel</h1>

        <!-- 2. Gérer les sorties matériel (colonnes « Confié – … » de « Log Événements ») -->
        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <h3>Gérer les sorties matériel</h3>
                <a class="bouton bo-petit-bouton bo-lien-archives" href="/back-office/encadrant"
                    ><span aria-hidden="true">←</span> Mon espace encadrant</a
                >
            </div>
            <!-- Canyon ou escalade : la sortie de matériel se fait différemment selon l'activité -->
            {#if data.autorises.length === 0}
                <p class="bo-bientot">
                    Seuls les encadrants canyon et les encadrants escalade peuvent sortir du matériel.
                </p>
            {:else}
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
                {#if page.url.searchParams.get("rentre")}
                    <p class="bo-ok bo-message-rentre" role="status">Retour enregistré.</p>
                {/if}
                {#if !data.etat}
                    <p class="bo-bientot">L’état du matériel est momentanément indisponible.</p>
                {:else}
                    <h4 class="bo-vue-titre">Sorties en cours</h4>
                    {#if data.etat.ouvertes.length === 0}
                        <p class="bo-bientot">Tout le matériel est rentré.</p>
                    {:else}
                        <ul class="bo-ouvertes">
                            {#each data.etat.ouvertes as o (o.cle)}
                                <li>
                                    <div>
                                        <strong>{o.evenement || o.cle}</strong>
                                        <span class="petit">{o.date}{o.libre ? " · sans événement" : ""} · {o.nombre} pièce{o.nombre > 1 ? "s" : ""} dehors</span>
                                        {#if o.sortiPar}<span class="petit bo-ouverte-par">Sorti par {o.sortiPar}{o.misAJour ? ` · mis à jour le ${o.misAJour.replace(" ", " à ")}` : ""}</span>{/if}
                                    </div>
                                    <div class="bo-ouverte-actions">
                                        <a
                                            class="bouton bo-petit-bouton"
                                            href={o.libre
                                                ? `?type=${data.typeChoisi}&vue=sortir&mode=libre&sortie=${encodeURIComponent(o.cle)}`
                                                : `?type=${data.typeChoisi}&vue=sortir&evenement=${encodeURIComponent(o.cle)}`}>Sortir du matériel</a
                                        >
                                        <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=rentrer&sortie={encodeURIComponent(o.cle)}">Rentrer du matériel</a>
                                        <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(o.cle)}">Assigner</a>
                                    </div>
                                </li>
                            {/each}
                        </ul>
                    {/if}
                    <p class="bo-sortir-libre">
                        <a class="bouton bo-petit-bouton" href="?type={data.typeChoisi}&vue=sortir&mode=libre&sortie=nouvelle">Sortir du matériel sans événement</a>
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
                                                    >{#if ou.prenom}<small>{ou.prenom}</small>{/if}<small>{ou.titre}</small>{#if ou.qui}<small>pour {ou.qui}</small>{/if}</span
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
                        {#if inscrits.length}
                            <!-- Personnes inscrites à la sortie : un appui pour choisir -->
                            <p class="bo-liste-personnes-titre">Personne</p>
                            <ul class="bo-liste-personnes" aria-label="Personnes inscrites">
                                {#each inscrits as p (p.email)}
                                    <li>
                                        <a
                                            class:choisie={data.personne?.email === p.email}
                                            aria-current={data.personne?.email === p.email ? "true" : undefined}
                                            href="?type={data.typeChoisi}&vue=assigner&sortie={encodeURIComponent(data.aAssigner.cle)}&pour={encodeURIComponent(p.email)}"
                                            >{p.nom}</a
                                        >
                                    </li>
                                {/each}
                            </ul>
                        {:else}
                            <!-- Sortie sans inscrits (sans événement) : choix parmi tous les membres -->
                            <form method="GET" action="" class="bo-choix-evenement">
                                <input type="hidden" name="type" value={data.typeChoisi} />
                                <input type="hidden" name="vue" value="assigner" />
                                <input type="hidden" name="sortie" value={data.aAssigner.cle} />
                                <label class="bo-champ">
                                    <span>Personne</span>
                                    <select name="pour" onchange={(e) => e.currentTarget.form?.requestSubmit()}>
                                        <option value="" selected={!data.personne}>Choisir une personne…</option>
                                        {#each data.personnes as p (p.email)}
                                            <option value={p.email} selected={data.personne?.email === p.email}>{p.nom}</option>
                                        {/each}
                                    </select>
                                </label>
                                <noscript><button type="submit" class="bouton">Afficher</button></noscript>
                            </form>
                        {/if}
                    {/if}

                    {#if data.aAssigner}
                        {@const a = data.aAssigner}
                        {#if a.assignations.length}
                            <div class="bo-assignations">
                                <p class="cm-demandes-titre">Déjà assigné</p>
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
                <h4 class="bo-vue-titre">Sortir du matériel</h4>
                <div class="bo-choix-mode" role="group" aria-label="Sortie liée à un événement ou non">
                    <a class="bo-mode-bouton" class:actif={!data.libre} aria-current={!data.libre ? "page" : undefined} href="?type={data.typeChoisi}&vue=sortir">Pour un événement</a>
                    <a class="bo-mode-bouton" class:actif={data.libre} aria-current={data.libre ? "page" : undefined} href="?type={data.typeChoisi}&vue=sortir&mode=libre">Sans événement</a>
                </div>
            {/if}

            {#if data.autorises.length === 0}
                <!-- message ci-dessus -->
            {:else if data.libre}
                {#if data.libres === null}
                    <p class="bo-bientot">Le suivi du matériel est momentanément indisponible.</p>
                {:else}
                    <form method="GET" action="" class="bo-choix-evenement">
                        <input type="hidden" name="type" value={data.typeChoisi} />
                        <input type="hidden" name="vue" value="sortir" />
                        <input type="hidden" name="mode" value="libre" />
                        <label class="bo-champ">
                            <span>Sortie sans événement</span>
                            <select name="sortie" onchange={(e) => e.currentTarget.form?.requestSubmit()}>
                                <option value="" selected={!data.libreChoisie}>Choisir…</option>
                                <option value="nouvelle" selected={data.libreChoisie?.cle === ""}>+ Nouvelle sortie de matériel</option>
                                {#each data.libres as l (l.cle)}
                                    <option value={l.cle} selected={data.libreChoisie?.cle === l.cle}>
                                        {l.date} · {l.motif} ({l.nombre} pièce{l.nombre > 1 ? "s" : ""}){l.enCours ? "" : " · rendu"}
                                    </option>
                                {/each}
                            </select>
                        </label>
                        <noscript><button type="submit" class="bouton">Afficher</button></noscript>
                    </form>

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
                                resultat={form?.sortie ?? (page.url.searchParams.get("ok") ? { ok: true } : null)}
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
                                            <span>Motif</span>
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
                <form method="GET" action="" class="bo-choix-evenement">
                    <input type="hidden" name="type" value={data.typeChoisi} />
                    <label class="bo-champ">
                        <span>Événement</span>
                        <select name="evenement" onchange={(e) => e.currentTarget.form?.requestSubmit()}>
                            <option value="" selected={!data.choisi}>Choisir un événement…</option>
                            {#each data.evenements as s (s.cle)}
                                <option value={s.cle} selected={data.choisi?.cle === s.cle}>
                                    {dateCourte(s.date)} · {s.nom || s.lieu} ({s.activite})
                                </option>
                            {/each}
                        </select>
                    </label>
                    <noscript><button type="submit" class="bouton">Afficher</button></noscript>
                </form>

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
                    {#if data.participants === null}
                        <p class="bo-bientot">Les inscriptions sont momentanément indisponibles.</p>
                    {:else if data.pieces.length === 0}
                        <p class="bo-bientot">Pas de matériel à sortir pour ce type d’activité.</p>
                    {:else if data.participants.length === 0}
                        <p class="bo-bientot">Personne n’est encore inscrit à cet événement.</p>
                    {:else}
                        <MaterielParticipants
                            cle={data.choisi.cle}
                            liste={data.participants}
                            pieces={data.pieces}
                            tailles={data.tailles}
                            numeros={data.numeros}
                            action="?type={data.typeChoisi}&evenement={encodeURIComponent(data.choisi.cle)}&/confier"
                            resultat={form?.confie ?? null}
                        />
                    {/if}
                {/if}
            {/if}
            {/if}
        </div>
    </div>
</section>
