<script lang="ts">
    import { abregerNoms } from "#lib/noms.ts";
    import { invalidateAll } from "$app/navigation";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    // Participants d'une sortie (« Prénom N. »), fournis par le serveur.
    const nomsDe = (cle: string) => data.participants?.[cle] ?? [];
    // « Auto limite inscription » = « oui » et « Places max » atteint : bouton « Complet » au lieu de « Je m'inscris ».
    function complet(s: { autoLimite: boolean; places: string; cle: string }) {
        const max = Number.parseInt(s.places, 10);
        return s.autoLimite && Number.isFinite(max) && max > 0 && nomsDe(s.cle).length >= max;
    }
    const LIEN_LOCATION_COMBI =
        "https://www.helloasso.com/associations/extreme-verticale/boutiques/location-combinaison-sortie-canyon-extreme-verticale";
    // Formulaire d'inscription à une sortie (fenêtre par-dessus la page).
    type SortieAffichee = NonNullable<typeof data.sorties>[number];
    let sortieChoisie: SortieAffichee | null = $state(null);
    let fenetreInscription: HTMLDialogElement | undefined = $state();
    // Sorties où le membre est inscrit : chargées du serveur, puis corrigées après chaque
    // inscription (true) ou désinscription (false) faite dans la page.
    let etatLocal: Record<string, boolean> = $state({});
    const inscrites = $derived(
        new Set([
            ...(data.inscriptions ?? []).filter((c) => etatLocal[c] !== false),
            ...Object.keys(etatLocal).filter((c) => etatLocal[c]),
        ]),
    );
    let envoiDesinscription = $state(false);
    let envoiInscription = $state(false);
    let retourInscription: { ok: boolean; message: string } | null = $state(null);

    // Matériel proposé dans le formulaire selon le type de sortie (même liste côté serveur).
    type Piece =
        | "casque"
        | "descendeur"
        | "longe"
        | "baudrierEscalade"
        | "baudrierCanyon"
        | "combinaison"
        | "tailleCombi"
        | "bidon"
        | "sac";
    const PIECES: Record<"escalade" | "canyon", [Piece, string][]> = {
        escalade: [
            ["casque", "Casque"],
            ["descendeur", "Assureur + Mousqueton"],
            ["longe", "Longe"],
            ["baudrierEscalade", "Baudrier escalade"],
        ],
        canyon: [
            ["casque", "Casque"],
            ["baudrierCanyon", "Baudrier canyon"],
            ["combinaison", "Combinaison"],
            ["tailleCombi", "Taille de combi"],
            ["bidon", "Bidon"],
            ["sac", "Sac"],
        ],
    };
    // Formulaire d'inscription : vide (pas besoin) ou « J’ai besoin », affiché « J’en ai besoin »
    // (valeur enregistrée dans « Log Événements », même liste côté serveur).
    const BESOIN = "J’ai besoin";
    const CHOIX_MATERIEL = ["", BESOIN];
    const CHOIX_TAILLE_COMBI = ["", "T0", "T1", "T2", "T3", "T4", "T5", "T6"];
    type TypeSortie = "escalade" | "canyon";
    function typeDeSortie(activite: string): TypeSortie | null {
        if (/canyon/i.test(activite)) return "canyon";
        if (/escalade|grimpe|bloc|grande voie/i.test(activite)) return "escalade";
        return null;
    }
    // Résumé de la carte : matériel demandé à l'inscription (enregistré dans « Log Événements »).
    function materielDemande(s: SortieAffichee): string[] {
        const type = typeDeSortie(s.activite);
        const choix = materielEnregistre[s.cle] ?? data.materielInscrit?.[s.cle] ?? {};
        if (!type) return [];
        return PIECES[type]
            .filter(([piece]) => piece !== "tailleCombi" && choix[piece] === BESOIN)
            .map(([piece, libelle]) =>
                piece === "combinaison" && choix.tailleCombi ? `${libelle} (${choix.tailleCombi})` : libelle,
            );
    }
    // Carte d'une sortie canyon où le membre a demandé une combinaison : bouton « Louer une combi ».
    function combiDemandee(s: SortieAffichee): boolean {
        const choix = materielEnregistre[s.cle] ?? data.materielInscrit?.[s.cle] ?? {};
        return typeDeSortie(s.activite) === "canyon" && choix.combinaison === BESOIN;
    }
    const typeChoisi = $derived.by(() => {
        const sortie = sortieChoisie as SortieAffichee | null;
        return sortie ? typeDeSortie(sortie.activite) : null;
    });
    // Réponses du formulaire : copie des réponses de l'onglet « Adherents », modifiable ici seulement.
    let materielInscription: Partial<Record<Piece, string>> = $state({});
    let chargementInscription = $state(false);
    let ouverture = 0;
    // Matériel des inscriptions faites depuis l'ouverture de la page (avant rechargement).
    let materielEnregistre: Record<string, Partial<Record<Piece, string>>> = $state({});
    const dejaInscrit = $derived.by(() => {
        const sortie = sortieChoisie as SortieAffichee | null;
        return sortie ? inscrites.has(sortie.cle) : false;
    });

    // Date de la carte : « 20 », « déc. », « dimanche ».
    function dateCarte(iso: string) {
        const d = new Date(`${iso}T12:00:00`);
        if (Number.isNaN(d.getTime())) return { jour: "", mois: "", semaine: "" };
        return {
            jour: String(d.getDate()),
            mois: d.toLocaleDateString("fr-FR", { month: "short" }).replace(/\.$/, ""),
            semaine: d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(/\.$/, ""),
        };
    }

    // Préremplissage d'après les réponses de l'onglet « Adherents ».
    function preremplir(type: TypeSortie | null, profil: Partial<Record<Piece, string>> | null | undefined) {
        const prerempli: Partial<Record<Piece, string>> = {};
        for (const [piece] of type ? PIECES[type] : []) {
            const valeur = profil?.[piece] ?? "";
            // « Je ne suis pas équipé(e) » dans « Adherents » → « J’ai besoin » pour cette sortie.
            if (piece === "tailleCombi") prerempli[piece] = CHOIX_TAILLE_COMBI.includes(valeur) ? valeur : "";
            else prerempli[piece] = /^je ne suis pas équipé|^j.ai besoin/i.test(valeur) ? BESOIN : "";
        }
        return prerempli;
    }
    async function ouvrirInscription(sortie: SortieAffichee) {
        sortieChoisie = sortie;
        retourInscription = null;
        const type = typeDeSortie(sortie.activite);
        // Affichage immédiat avec les données de la page…
        if (inscrites.has(sortie.cle)) {
            materielInscription = { ...(materielEnregistre[sortie.cle] ?? data.materielInscrit?.[sortie.cle] ?? {}) };
        } else {
            materielInscription = preremplir(type, data.materiel);
        }
        fenetreInscription?.showModal();
        // …puis relecture du classeur à l'instant même (« Log Événements », sinon « Adherents »).
        // (`jeton` : on ignore une réponse arrivée après l'ouverture d'une autre sortie.)
        const jeton = ++ouverture;
        chargementInscription = true;
        try {
            const reponse = await fetch(`/back-office/inscription?cle=${encodeURIComponent(sortie.cle)}`);
            const etat = (await reponse.json()) as {
                ok: boolean;
                inscrit?: boolean;
                materiel?: Partial<Record<Piece, string>>;
                profil?: Partial<Record<Piece, string>> | null;
            };
            if (etat.ok && ouverture === jeton) {
                if (etat.inscrit) {
                    etatLocal[sortie.cle] = true;
                    materielEnregistre[sortie.cle] = { ...(etat.materiel ?? {}) };
                    materielInscription = { ...(etat.materiel ?? {}) };
                } else {
                    etatLocal[sortie.cle] = false;
                    materielInscription = preremplir(type, etat.profil);
                }
            }
        } catch {
            // Hors ligne : on garde les données de la page.
        } finally {
            if (ouverture === jeton) chargementInscription = false;
        }
    }
    let sortieModifiee = $state(""); // clé de la sortie dont les modifications viennent d'être enregistrées
    let minuterieModifiee: ReturnType<typeof setTimeout> | undefined;
    async function confirmerInscription() {
        if (!sortieChoisie || envoiInscription) return;
        const modification = inscrites.has(sortieChoisie.cle);
        envoiInscription = true;
        retourInscription = null;
        try {
            const reponse = await fetch("/back-office/inscription", {
                // Déjà inscrit : mise à jour de la même ligne de « Log Événements ».
                method: modification ? "PUT" : "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    cle: sortieChoisie.cle,
                    // Pas de combinaison demandée : pas de taille de combi enregistrée.
                    materiel:
                        materielInscription.combinaison === BESOIN
                            ? materielInscription
                            : { ...materielInscription, tailleCombi: "" },
                }),
            });
            const resultat = (await reponse.json()) as { ok: boolean; deja?: boolean; message: string };
            retourInscription = resultat;
            if (resultat.ok) {
                if (!resultat.deja) {
                    materielEnregistre[sortieChoisie.cle] =
                        materielInscription.combinaison === BESOIN
                            ? { ...materielInscription }
                            : { ...materielInscription, tailleCombi: "" };
                }
                if (!modification) {
                    etatLocal[sortieChoisie.cle] = true;
                    // Liste des participants des cartes mise à jour.
                    invalidateAll();
                } else {
                    // Modification enregistrée : on ferme, et la carte le confirme pendant 7 secondes.
                    clearTimeout(minuterieModifiee);
                    sortieModifiee = sortieChoisie.cle;
                    minuterieModifiee = setTimeout(() => (sortieModifiee = ""), 7000);
                    fermerInscription();
                }
            }
        } catch {
            retourInscription = { ok: false, message: "Connexion impossible. Réessayez plus tard." };
        } finally {
            envoiInscription = false;
        }
    }
    async function desinscrire() {
        if (!sortieChoisie || envoiDesinscription) return;
        if (!confirm("Voulez-vous vraiment vous désinscrire de cette sortie ?")) return;
        const cle = sortieChoisie.cle;
        envoiDesinscription = true;
        retourInscription = null;
        try {
            const reponse = await fetch("/back-office/inscription", {
                method: "DELETE",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ cle }),
            });
            const resultat = (await reponse.json()) as { ok: boolean; message: string };
            retourInscription = resultat;
            if (resultat.ok) {
                // Comme si le membre n'avait jamais été inscrit : formulaire prérempli depuis « Adherents ».
                etatLocal[cle] = false;
                delete materielEnregistre[cle];
                materielInscription = preremplir(typeDeSortie(sortieChoisie.activite), data.materiel);
                invalidateAll();
            }
        } catch {
            retourInscription = { ok: false, message: "Connexion impossible. Réessayez plus tard." };
        } finally {
            envoiDesinscription = false;
        }
    }
    function fermerInscription() {
        fenetreInscription?.close();
    }
</script>

<svelte:head>
    <title>Mon espace · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- Une seule section : « Mon espace », avec les emprunts de matériel puis les sorties -->
<section id="mon-espace" class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Mon espace</h1>
        <div id="materiel" class="bo-partie">
        <div class="bo-emprunts-entete">
            <h2 class="bo-partie-titre">Mes emprunts matériels</h2>
            {#if data.emprunts?.length}
                <p class="bo-emprunts-aide">Matériel confié par le club et pas encore rendu.</p>
            {/if}
        </div>
        {#if data.emprunts === null}
            <p class="bo-bientot">La liste de vos emprunts est momentanément indisponible.</p>
        {:else if data.emprunts.length === 0}
            <p class="bo-bientot">Vous n’avez aucun matériel en prêt actuellement.</p>
        {:else}
            <div class="bo-emprunts-defile">
                <table class="bo-emprunts">
                    <thead>
                        <tr>
                            <th scope="col">Matériel</th>
                            <th scope="col">Date</th>
                            <th scope="col">Sortie</th>
                            <th scope="col">Activité</th>
                            <th scope="col">Détail</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each data.emprunts as e, i (i)}
                            <tr>
                                <td><strong>{e.materiel}</strong></td>
                                <td>{e.date}</td>
                                <td>{e.sortie}</td>
                                <td>{e.activite}</td>
                                <td>{e.detail || "—"}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
        {/if}
        </div>

        <div id="sorties" class="bo-partie">
        <h2 class="bo-partie-titre">Sorties &amp; événements</h2>
        {#if data.sorties === null}
            <p class="bo-bientot">Le programme des sorties est momentanément indisponible.</p>
        {:else if data.sorties.length === 0}
            <p class="bo-bientot">Aucune sortie programmée pour le moment. Revenez bientôt&nbsp;!</p>
        {:else}
            <div class="bo-cartes-sorties">
                {#each data.sorties as s (s.date + s.nom + s.lieu)}
                    {@const d = dateCarte(s.date)}
                    {@const type = typeDeSortie(s.activite)}
                    <article class="bo-carte-sortie" data-type={type ?? "autre"}>
                        <div class="bo-carte-bandeau">
                            <div class="bo-carte-date" aria-hidden="true">
                                <span class="bo-carte-semaine">{d.semaine}</span>
                                <span class="bo-carte-jour">{d.jour}</span>
                                <span class="bo-carte-mois">{d.mois}</span>
                            </div>
                        </div>
                        <div class="bo-carte-corps">
                            <p class="visuellement-cache">{s.dateTexte}</p>
                            <div class="bo-carte-tete">
                                {#if s.activite}<span class="bo-carte-activite">{s.activite}</span>{/if}
                                <h3 class:bo-titre-clos={s.inscriptionsCloses}>{s.nom || s.lieu}</h3>
                                {#if s.inscriptionsCloses}<span class="bo-carte-clos">Inscription clôturée</span>{/if}
                                {#if inscrites.has(s.cle)}<span class="bo-carte-statut">✓ Inscrit(e)</span>{/if}
                                {#if s.reserveEncadrants}<span class="bo-reserve">Encadrants uniquement</span>{/if}
                            </div>
                            <dl class="bo-carte-infos">
                                {#if s.lieu}
                                    <div>
                                        <dt>
                                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>Lieu
                                        </dt>
                                        <dd>{s.lieu}</dd>
                                    </div>
                                {/if}
                                {#if s.niveau}
                                    <div>
                                        <dt>
                                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z" /></svg>Niveau requis
                                        </dt>
                                        <dd>{s.niveau}</dd>
                                    </div>
                                {/if}
                                <div>
                                    <dt>
                                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" /></svg>Inscrits
                                    </dt>
                                    <dd>{nomsDe(s.cle).length}{s.places ? ` / ${s.places}` : ""}</dd>
                                </div>
                                {#if s.dateLimiteTexte}
                                    <div>
                                        <dt>
                                            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></svg>Inscription jusqu’au
                                        </dt>
                                        <dd>{s.dateLimiteTexte}</dd>
                                    </div>
                                {/if}
                                {#if s.encadrant}
                                    <div>
                                        <dt>
                                            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></svg>Encadrant(s)
                                        </dt>
                                        <dd>{abregerNoms(s.encadrant)}</dd>
                                    </div>
                                {/if}
                            </dl>
                            {#if inscrites.has(s.cle) && typeDeSortie(s.activite)}
                                {@const demandes = materielDemande(s)}
                                <div class="bo-carte-demande">
                                    <span class="bo-carte-demande-titre">J’ai besoin de :</span>
                                    {#if demandes.length}
                                        <ul>
                                            {#each demandes as libelle (libelle)}<li>{libelle}</li>{/each}
                                        </ul>
                                    {:else}
                                        <span class="bo-carte-demande-vide">Aucun</span>
                                    {/if}
                                </div>
                            {/if}
                            <div class="bo-carte-demande bo-carte-participants">
                                <span class="bo-carte-demande-titre">Participants{nomsDe(s.cle).length ? ` (${nomsDe(s.cle).length})` : ""}</span>
                                {#if nomsDe(s.cle).length}
                                    <ul>
                                        {#each nomsDe(s.cle) as nom, i (nom + i)}<li>{nom}</li>{/each}
                                    </ul>
                                {:else}
                                    <span class="bo-carte-demande-vide">Aucun pour le moment</span>
                                {/if}
                            </div>
                        </div>
                        <div class="bo-carte-pied">
                            <p class="bo-carte-modifiee" role="status">{sortieModifiee === s.cle ? "Modifications enregistrées." : ""}</p>
                            {#if inscrites.has(s.cle)}
                                <button
                                    type="button"
                                    class="bo-carte-bouton inscrit"
                                    aria-label="Inscrit(e) — voir ou modifier mon inscription"
                                    onclick={() => ouvrirInscription(s)}>✓ Inscrit(e)</button
                                >
                                {#if combiDemandee(s)}
                                    <a
                                        class="bo-carte-bouton bo-carte-combi"
                                        href={LIEN_LOCATION_COMBI}
                                        target="_blank"
                                        rel="noopener noreferrer">Louer une combi</a
                                    >
                                {/if}
                            {:else if s.inscriptionsCloses}
                                <button type="button" class="bo-carte-bouton bo-carte-complet" disabled>Inscription clôturée</button>
                            {:else if complet(s)}
                                <button type="button" class="bo-carte-bouton bo-carte-complet" disabled>Complet</button>
                            {:else}
                                <button type="button" class="bo-carte-bouton" onclick={() => ouvrirInscription(s)}
                                    >Je m’inscris <span aria-hidden="true">→</span></button
                                >
                            {/if}
                        </div>
                    </article>
                {/each}
            </div>
        {/if}
        </div>
    </div>
</section>

<dialog
    class="bo-fenetre"
    bind:this={fenetreInscription}
    aria-labelledby="titre-inscription"
    onclose={() => (sortieChoisie = null)}
    onclick={(e) => {
        if (e.target === fenetreInscription) fermerInscription();
    }}
>
    {#if sortieChoisie}
        <form class="bo-inscription" method="dialog">
            <div class="bo-fenetre-entete">
                <h2 id="titre-inscription">Inscription à la sortie</h2>
                <button type="button" class="bo-fenetre-fermer" aria-label="Fermer" onclick={fermerInscription}
                    >×</button
                >
            </div>
            <dl class="bo-inscription-infos">
                <dt>Date</dt>
                <dd class="bo-majuscule">{sortieChoisie.dateTexte}</dd>
                <dt>Activité</dt>
                <dd>{sortieChoisie.activite || "—"}</dd>
                <dt>Titre de l’activité</dt>
                <dd>{sortieChoisie.nom || sortieChoisie.lieu || "—"}</dd>
                <dt>Niveau requis</dt>
                <dd>{sortieChoisie.niveau || "—"}</dd>
                <dt>Encadrant(s)</dt>
                <dd>{abregerNoms(sortieChoisie.encadrant) || "—"}</dd>
                <dt>Commentaire de l’encadrant</dt>
                <dd class="texte-libre">{sortieChoisie.commentaire || "—"}</dd>
            </dl>
            {#if typeChoisi}
                <fieldset class="bo-inscription-materiel">
                    <legend>
                        {dejaInscrit ? "Matériel demandé" : "Matériel à emprunter"} · {typeChoisi === "canyon"
                            ? "Canyon"
                            : "Escalade"}
                    </legend>
                    <p class="bo-inscription-aide">
                        {#if dejaInscrit}
                            Enregistré lors de votre inscription. Vous pouvez le modifier puis enregistrer.
                        {:else}
                            Prérempli d’après «&nbsp;Mes informations&nbsp;». Vous pouvez le modifier si
                            nécessaire.
                        {/if}
                    </p>
                    {#each PIECES[typeChoisi].filter(([p]) => p !== "tailleCombi" || materielInscription.combinaison === BESOIN) as [piece, libelle] (piece)}
                        <div class="bo-inscription-ligne">
                            <label for="insc-{piece}">{libelle}</label>
                            <select
                                id="insc-{piece}"
                                bind:value={materielInscription[piece]}
                            >
                                {#each piece === "tailleCombi" ? CHOIX_TAILLE_COMBI : CHOIX_MATERIEL as option (option)}
                                    <option value={option}>{option === BESOIN ? "J’en ai besoin" : option}</option>
                                {/each}
                            </select>
                        </div>
                    {/each}
                    {#if typeChoisi === "canyon" && materielInscription.combinaison === BESOIN}
                        <p class="bo-inscription-combi">
                            <a class="bouton plein bouton-combi" href={LIEN_LOCATION_COMBI} target="_blank" rel="noopener noreferrer">
                                Louer une combi
                            </a>
                        </p>
                    {/if}
                </fieldset>
            {/if}
            {#if retourInscription}
                <p class={retourInscription.ok ? "bo-inscription-ok" : "bo-erreur"} role="status">
                    {retourInscription.message}
                </p>
            {/if}
            <div class="bo-inscription-actions">
                <button type="button" class="bouton" onclick={fermerInscription}>Fermer</button>
                {#if dejaInscrit}
                    <button
                        type="button"
                        class="bouton bouton-desinscrire"
                        disabled={envoiDesinscription || envoiInscription || chargementInscription}
                        onclick={desinscrire}
                    >
                        {envoiDesinscription ? "Désinscription…" : "Se désinscrire"}
                    </button>
                {/if}
                {#if !dejaInscrit || typeChoisi}
                    <button
                        type="button"
                        class="bouton plein"
                        disabled={envoiInscription || envoiDesinscription || chargementInscription}
                        onclick={confirmerInscription}
                    >
                        {envoiInscription
                            ? "Envoi…"
                            : chargementInscription
                              ? "Vérification…"
                              : dejaInscrit
                                ? "Enregistrer les modifications"
                                : "Je m’inscris"}
                    </button>
                {/if}
            </div>
        </form>
    {/if}
</dialog>
