<script lang="ts">
    // Tout l'inventaire (« Matériel canyon » / « Matériel escalade ») à cocher pour la sortie, d'un geste ;
    // le matériel sans numéro se compte avec − / +. Enregistré dans l'onglet « Matériel sorti ».
    import { enhance } from "$app/forms";

    type Piece = { id: string; categorie: string; etiquette: string; quantite?: true };
    let {
        cle,
        inventaire,
        coches,
        quantites = {},
        ailleurs,
        assignes = {},
        demandes,
        action,
        resultat = null,
        champs,
        nouvelle = false,
        max,
        boutonTexte = "Enregistrer",
        mouvements = false,
    }: {
        cle: string;
        inventaire: { categorie: string; pieces: Piece[]; quantites?: true }[];
        coches: string[];
        quantites?: Record<string, number>;
        ailleurs: Record<string, string>;
        /** À qui chaque pièce dehors est assignée. */
        assignes?: Record<string, string>;
        demandes: { libelle: string; nombre: number; detail: string }[];
        action: string;
        resultat?: { ok?: boolean; nombre?: number; erreur?: string } | null;
        /** Champs en plus en haut du formulaire (sortie sans événement : date et motif). */
        champs?: import("svelte").Snippet;
        /** Nouvelle sortie : on peut enregistrer dès qu'une pièce est cochée. */
        nouvelle?: boolean;
        /** Nombre maximum par matériel sans numéro (assigner : ce qui est dehors). */
        max?: Record<string, number>;
        boutonTexte?: string;
        /** Sortie existante : cocher sort la pièce, décocher la rentre (l'aide et le résumé le disent). */
        mouvements?: boolean;
    } = $props();

    // Ce qui est enregistré (vient du serveur) ; le choix en cours repart de là après chaque enregistrement.
    const signature = (c: Iterable<string>, q: Record<string, number>) =>
        [...c].sort().join("|") +
        "#" +
        Object.entries(q)
            .filter(([, n]) => n > 0)
            .sort()
            .map(([k, n]) => `${k}=${n}`)
            .join("|");
    const enregistre = $derived(signature(coches, quantites));
    let choixLocal: Set<string> | null = $state(null);
    let nombresLocal: Record<string, number> | null = $state(null);
    let base = $state("");
    const aJour = $derived(base === enregistre);
    const choix = $derived(choixLocal && aJour ? choixLocal : new Set(coches));
    const nombres = $derived(nombresLocal && aJour ? nombresLocal : { ...quantites });
    const changer = (n: Set<string>, q: Record<string, number> = nombres) => {
        base = enregistre;
        choixLocal = n;
        nombresLocal = q;
    };
    const ajouter = (id: string, d: number) =>
        changer(choix, { ...nombres, [id]: Math.max(0, Math.min(max?.[id] ?? 99, (nombres[id] ?? 0) + d)) });
    const modifie = $derived(signature(choix, nombres) !== enregistre);
    const total = $derived(choix.size + Object.values(nombres).reduce((a, n) => a + n, 0));
    // Ce que l'enregistrement va changer : pièces qui sortent et pièces qui rentrent.
    const ecarts = $derived(
        [...new Set([...Object.keys(nombres), ...Object.keys(quantites)])].map((k) => (nombres[k] ?? 0) - (quantites[k] ?? 0)),
    );
    const nbSort = $derived(
        [...choix].filter((id) => !coches.includes(id)).length + ecarts.reduce((a, n) => a + Math.max(0, n), 0),
    );
    const nbRentre = $derived(
        coches.filter((id) => !choix.has(id)).length + ecarts.reduce((a, n) => a + Math.max(0, -n), 0),
    );
    let envoi = $state(false);

    const basculer = (id: string) => {
        const n = new Set(choix);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        changer(n);
    };
    const nbDans = (g: { pieces: Piece[] }) => g.pieces.filter((p) => choix.has(p.id)).length;
    const nbCompte = (g: { pieces: Piece[] }) => g.pieces.reduce((a, p) => a + (nombres[p.id] ?? 0), 0);
</script>

{#if demandes.length}
    <div class="cm-demandes">
        <p class="cm-demandes-titre">Demandé par les inscrits</p>
        <ul>
            {#each demandes as d (d.libelle)}
                <li><strong>{d.nombre}</strong> {d.libelle}{d.detail ? ` (${d.detail})` : ""}</li>
            {/each}
        </ul>
    </div>
{/if}

<form
    method="POST"
    {action}
    class="cm"
    use:enhance={() => {
        envoi = true;
        return async ({ update }) => {
            await update({ reset: false });
            envoi = false;
        };
    }}
>
    <input type="hidden" name="cle" value={cle} />
    {@render champs?.()}
    {#if mouvements}
        <p class="bo-rentrer-aide">Cochez ce que vous sortez, décochez ce que vous rentrez, puis enregistrez.</p>
    {/if}
    {#each [...choix] as id (id)}<input type="hidden" name="piece" value={id} />{/each}
    {#each Object.entries(nombres).filter(([, n]) => n > 0) as [id, n] (id)}<input type="hidden" name={`qte:${id}`} value={n} />{/each}

    {#each inventaire as g (g.categorie)}
        {#if g.quantites}
            <section class="cm-groupe">
                <div class="cm-groupe-entete">
                    <h4>{g.categorie} <span class="cm-compte">{nbCompte(g)}</span></h4>
                </div>
                <ul class="cm-quantites">
                    {#each g.pieces as p (p.id)}
                        {@const n = nombres[p.id] ?? 0}
                        <li class:compte={n > 0}>
                            <span class="cm-quantite-nom"
                                >{p.etiquette}{#if assignes[p.id]}<span class="cm-ailleurs">pour {assignes[p.id]}</span>{/if}</span
                            >
                            <span class="cm-stepper">
                                <button type="button" aria-label="Un de moins : {p.etiquette}" disabled={n === 0} onclick={() => ajouter(p.id, -1)}>−</button>
                                <output aria-live="polite">{n}</output>
                                <button type="button" aria-label="Un de plus : {p.etiquette}" disabled={n >= (max?.[p.id] ?? 99)} onclick={() => ajouter(p.id, 1)}>+</button>
                            </span>
                        </li>
                    {/each}
                </ul>
            </section>
        {:else}
        <section class="cm-groupe">
            <div class="cm-groupe-entete">
                <h4>{g.categorie} <span class="cm-compte">{nbDans(g)} / {g.pieces.length}</span></h4>
            </div>
            <div class="cm-pieces">
                {#each g.pieces as p (p.id)}
                    {@const pris = ailleurs[p.id]}
                    <button
                        type="button"
                        class="cm-piece"
                        class:coche={choix.has(p.id)}
                        aria-pressed={choix.has(p.id)}
                        disabled={!!pris && !choix.has(p.id)}
                        title={pris ? `Déjà sorti : ${pris}` : ""}
                        onclick={() => basculer(p.id)}
                    >
                        <span class="cm-coche" aria-hidden="true">{choix.has(p.id) ? "✓" : ""}</span>
                        <span class="cm-texte">
                            {p.etiquette}
                            {#if assignes[p.id]}<span class="cm-ailleurs">pour {assignes[p.id]}</span>{/if}
                            {#if pris}<span class="cm-ailleurs">{choix.has(p.id) ? "aussi : " : ""}{pris}</span>{/if}
                        </span>
                    </button>
                {/each}
            </div>
        </section>
        {/if}
    {/each}

    <div class="cm-barre">
        <p class="cm-total">
            <strong>{total}</strong> pièce{total > 1 ? "s" : ""}{mouvements ? " dehors" : ""}
            {#if resultat?.erreur}
                <span class="bo-erreur" role="alert">{resultat.erreur}</span>
            {:else if resultat?.ok && !modifie}
                <span class="bo-ok" role="status">Enregistré</span>
            {:else if modifie}
                <span class="cm-modifie"
                    >{#if mouvements}{[nbSort ? `${nbSort} à sortir` : "", nbRentre ? `${nbRentre} à rentrer` : ""].filter(Boolean).join(" · ")}{" — pas encore enregistré"}{:else}Pas encore enregistré{/if}</span
                >
            {/if}
        </p>
        <button type="submit" class="bouton plein cm-enregistrer" disabled={envoi || !modifie || (nouvelle && total === 0)}>
            {envoi ? "Enregistrement…" : boutonTexte}
        </button>
    </div>
</form>
