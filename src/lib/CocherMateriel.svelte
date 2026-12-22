<script lang="ts">
    // Tout l'inventaire (« Matériel canyon » / « Matériel escalade ») à cocher pour la sortie, d'un geste ;
    // le matériel sans numéro se compte avec − / +. Enregistré dans l'onglet « Matériel sorti ».
    import { enhance } from "$app/forms";
    import { cleCorde, estCorde, lireCorde } from "./cordes.ts";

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
        max,
        boutonTexte = "Enregistrer",
        mouvements = false,
        cordesPrises,
        lienTailles = "",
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
        /** Champs en plus en haut du formulaire (assigner : activité et personne). */
        champs?: import("svelte").Snippet;
        /** Nombre maximum par matériel sans numéro (assigner : ce qui est dehors). */
        max?: Record<string, number>;
        boutonTexte?: string;
        /** Sortie existante : cocher sort la pièce, décocher la rentre (l'aide et le résumé le disent). */
        mouvements?: boolean;
        /** Assigner : cordes déjà données à d'autres, par taille (« Corde 60 m » → noms). Une case par corde. */
        cordesPrises?: Record<string, string[]>;
        /** Assigner : page où indiquer la taille des cordes. */
        lienTailles?: string;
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
    // Cordes : une ligne par corde sortie, avec sa taille (pas dans « Assigner », où chaque taille est une pièce).
    type Corde = { id: string; base: string; taille: string; origine: string | null };
    const aTaille = (id: string) => mouvements && estCorde(id);
    let cordesLocal: Corde[] | null = $state(null);
    let numero = 0;
    const cordesEnregistrees = $derived(
        Object.entries(quantites)
            .filter(([k]) => aTaille(k))
            .flatMap(([k, n]) => Array.from({ length: n }, (_, i): Corde => ({ id: `${k}#${i}`, ...lireCorde(k), origine: k }))),
    );
    const cordes = $derived(cordesLocal && aJour ? cordesLocal : cordesEnregistrees);
    const cordesDe = (id: string) => cordes.filter((c) => c.base === id);
    const changerCordes = (c: Corde[]) => {
        changer(choix);
        cordesLocal = c;
    };
    const ajouterCorde = (id: string) =>
        changerCordes([...cordes, { id: `nouvelle#${numero++}`, base: id, taille: "", origine: null }]);
    /** À qui est cette corde déjà dehors : le nom de même rang parmi celles de sa taille. */
    const nomCorde = (c: Corde) => (c.origine ? (assignes[c.origine]?.split(", ")[Number(c.id.split("#")[1])] ?? "") : "");
    const retirerCorde = (c: Corde | undefined) => changerCordes(cordes.filter((x) => x !== c));
    const changerTaille = (c: Corde, taille: string) =>
        changerCordes(cordes.map((x) => (x === c ? { ...x, taille: taille.replace(/\D/g, "").replace(/^0+/, "").slice(0, 3) } : x)));
    /** Tailles corrigées sur des cordes déjà dehors : [avant, après]. */
    const corrigees = $derived(
        cordes.flatMap((c) => (c.origine && c.origine !== cleCorde(c.base, c.taille) ? [[c.origine, cleCorde(c.base, c.taille)]] : [])),
    );
    const choix = $derived(choixLocal && aJour ? choixLocal : new Set(coches));
    const nombresHorsCordes = $derived(
        nombresLocal && aJour ? nombresLocal : Object.fromEntries(Object.entries(quantites).filter(([k]) => !aTaille(k))),
    );
    /** Tout le matériel sans numéro, les cordes comptées par taille. */
    const nombres = $derived.by(() => {
        const n = { ...nombresHorsCordes };
        for (const c of cordes) n[cleCorde(c.base, c.taille)] = (n[cleCorde(c.base, c.taille)] ?? 0) + 1;
        return n;
    });
    const changer = (n: Set<string>, q: Record<string, number> = nombresHorsCordes) => {
        cordesLocal = cordes;
        casesLocal = cases;
        base = enregistre;
        choixLocal = n;
        nombresLocal = q;
    };
    const ajouter = (id: string, d: number) =>
        changer(choix, { ...nombresHorsCordes, [id]: Math.max(0, Math.min(max?.[id] ?? 99, (nombres[id] ?? 0) + d)) });
    // Assigner : une case par corde. Deux cordes de même taille se valent : seul leur nombre est enregistré.
    const enCases = (id: string) => !!cordesPrises && estCorde(id);
    let casesLocal: Set<string> | null = $state(null);
    const cases = $derived(
        casesLocal && aJour
            ? casesLocal
            : new Set(
                  Object.entries(quantites)
                      .filter(([k]) => enCases(k))
                      .flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${k}#${i}`)),
              ),
    );
    const basculerCorde = (cleDe: string, id: string) => {
        const n = new Set(cases);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        ajouter(cleDe, n.has(id) ? 1 : -1);
        casesLocal = n;
    };
    /** Les cordes d'un groupe : celles qu'on peut donner, puis celles que d'autres ont déjà. */
    const casesDe = (g: { pieces: Piece[] }) =>
        g.pieces
            .filter((p) => enCases(p.id))
            .flatMap((p) => [
                ...Array.from({ length: max?.[p.id] ?? 0 }, (_, i) => ({ id: `${p.id}#${i}`, cle: p.id, qui: "" })),
                ...(cordesPrises?.[p.id] ?? []).map((qui, i) => ({ id: `${p.id}#pris${i}`, cle: p.id, qui })),
            ])
            .sort((a, b) => (Number(lireCorde(a.cle).taille) || 1000) - (Number(lireCorde(b.cle).taille) || 1000));
    const modifie = $derived(signature(choix, nombres) !== enregistre);
    const total = $derived(choix.size + Object.values(nombres).reduce((a, n) => a + n, 0));
    // Ce que l'enregistrement va changer : pièces qui sortent et pièces qui rentrent.
    const ecarts = $derived.by(() => {
        const avant = { ...quantites };
        for (const [de, vers] of corrigees) {
            avant[de] -= 1;
            avant[vers] = (avant[vers] ?? 0) + 1;
        }
        return [...new Set([...Object.keys(nombres), ...Object.keys(avant)])].map((k) => (nombres[k] ?? 0) - (avant[k] ?? 0));
    });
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
    const nbCompte = (g: { pieces: Piece[] }) => g.pieces.reduce((a, p) => a + (aTaille(p.id) ? cordesDe(p.id).length : (nombres[p.id] ?? 0)), 0);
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
    {#each corrigees as [de, vers], i (i)}<input type="hidden" name="taille" value={`${de}→${vers}`} />{/each}

    {#each inventaire as g (g.categorie)}
        {#if g.quantites}
            {@const lesCordes = casesDe(g)}
            {@const reste = { pieces: g.pieces.filter((p) => !enCases(p.id)) }}
            {#if lesCordes.length}
                <section class="cm-groupe">
                    <div class="cm-groupe-entete">
                        <h4>Cordes sans numéro <span class="cm-compte">{lesCordes.filter((c) => cases.has(c.id)).length} / {lesCordes.length}</span></h4>
                    </div>
                    <div class="cm-pieces">
                        {#each lesCordes as c (c.id)}
                            <button
                                type="button"
                                class="cm-piece"
                                class:coche={cases.has(c.id)}
                                aria-pressed={cases.has(c.id)}
                                disabled={!!c.qui}
                                onclick={() => basculerCorde(c.cle, c.id)}
                            >
                                <span class="cm-coche" aria-hidden="true">{cases.has(c.id) ? "✓" : ""}</span>
                                <span class="cm-texte">
                                    {c.cle}
                                    {#if !lireCorde(c.cle).taille}<span class="cm-ailleurs">taille non indiquée</span>{/if}
                                    {#if c.qui}<span class="cm-ailleurs">pour {c.qui}</span>{/if}
                                </span>
                            </button>
                        {/each}
                    </div>
                    {#if lienTailles && lesCordes.some((c) => !lireCorde(c.cle).taille)}
                        <p class="cm-cordes-aide">
                            Pour voir la taille ici, <a href={lienTailles}>indiquez-la dans « Sortir / rentrer du matériel »</a>.
                        </p>
                    {/if}
                </section>
            {/if}
            {#if reste.pieces.length}
            <section class="cm-groupe">
                <div class="cm-groupe-entete">
                    <h4>{g.categorie} <span class="cm-compte">{nbCompte(reste)}</span></h4>
                </div>
                <ul class="cm-quantites">
                    {#each reste.pieces as p (p.id)}
                        {#if aTaille(p.id)}
                            {@const siennes = cordesDe(p.id)}
                            <li class="cm-cordes" class:compte={siennes.length > 0}>
                                <div class="cm-cordes-entete">
                                    <span class="cm-quantite-nom">{p.etiquette}</span>
                                    <span class="cm-stepper">
                                        <button type="button" aria-label="Un de moins : {p.etiquette}" disabled={siennes.length === 0} onclick={() => retirerCorde(siennes.at(-1))}>−</button>
                                        <output aria-live="polite">{siennes.length}</output>
                                        <button type="button" aria-label="Un de plus : {p.etiquette}" disabled={siennes.length >= 99} onclick={() => ajouterCorde(p.id)}>+</button>
                                    </span>
                                </div>
                                {#each siennes as c, i (c.id)}
                                    <div class="cm-corde">
                                        <label>
                                            <span>{p.etiquette} {i + 1}</span>
                                            <input
                                                type="text"
                                                inputmode="numeric"
                                                maxlength="3"
                                                placeholder="Taille"
                                                autocomplete="off"
                                                value={c.taille}
                                                oninput={(e) => {
                                                    changerTaille(c, e.currentTarget.value);
                                                    e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").replace(/^0+/, "");
                                                }}
                                            />
                                            <span>m</span>
                                        </label>
                                        {#if nomCorde(c)}<span class="cm-ailleurs">pour {nomCorde(c)}</span>{/if}
                                        <button type="button" class="cm-corde-retirer" aria-label="{c.origine ? "Rentrer" : "Retirer"} : {p.etiquette} {i + 1}" title={c.origine ? "Rentrer cette corde" : "Retirer cette ligne"} onclick={() => retirerCorde(c)}>×</button>
                                    </div>
                                {/each}
                            </li>
                        {:else}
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
                        {/if}
                    {/each}
                </ul>
            </section>
            {/if}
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
                <span class="cm-enregistre" role="status">✓ Le matériel est enregistré.</span>
            {:else if modifie}
                <span class="cm-modifie"
                    >{#if mouvements}{[nbSort ? `${nbSort} à sortir` : "", nbRentre ? `${nbRentre} à rentrer` : "", corrigees.length ? `${corrigees.length} taille${corrigees.length > 1 ? "s" : ""} à changer` : ""].filter(Boolean).join(" · ")}{" — pas encore enregistré"}{:else}Pas encore enregistré{/if}</span
                >
            {/if}
        </p>
        <button type="submit" class="bouton plein cm-enregistrer" disabled={envoi || !modifie}>
            {envoi ? "Enregistrement…" : boutonTexte}
        </button>
    </div>
</form>
