<script lang="ts">
    // Matériel confié / rendu de chaque participant d'un événement (colonnes « Confié » et « Rendu »
    // de « Log Événements »). Utilisé par « Gérer les sorties matériel » et par la page « Gérer » d'un événement.
    import { enhance } from "$app/forms";

    type Choix = Record<string, string | undefined>;
    type Personne = { email: string; nom: string; prenom: string; demande: Choix; confie: Choix; rendu: Choix };
    let {
        cle,
        liste,
        pieces,
        tailles,
        numeros = {},
        action,
        resultat = null,
    }: {
        cle: string;
        liste: Personne[];
        pieces: { piece: string; libelle: string }[];
        tailles: string[];
        /** Numéros (« EV 1 »…) par pièce, lus dans « Matériel canyon » / « Matériel escalade ». Vide : case à cocher. */
        numeros?: Record<string, string[]>;
        action: string;
        resultat?: { email: string; ok?: boolean; erreur?: string } | null;
    } = $props();
    let envoiConfie: string | null = $state(null);
    const nomPersonne = (p: Personne) => `${p.prenom} ${p.nom}`.trim() || p.email;
    const court = (p: Personne) => `${p.prenom} ${p.nom.charAt(0)}.`.trim();
    // Numéro déjà confié (et pas rendu) à un autre participant : non proposé une seconde fois.
    const pris = (piece: string, numero: string, moi: Personne) =>
        liste.find((q) => q.email !== moi.email && q.confie[piece] === numero && !q.rendu[piece]);
    const avecNumeros = $derived(Object.values(numeros).some((n) => n.length));
</script>

<p class="bo-sortir-aide">
    {#if avecNumeros}
        Choisissez le numéro des pièces numérotées et cochez les autres pièces remises à la personne, puis
        enregistrez. Les pièces demandées sont signalées en bleu. Au retour, cochez « Rendu » à côté de chaque
        pièce rendue, puis enregistrez.
    {:else}
        Cochez le matériel remis à chaque personne, puis enregistrez. Les pièces demandées sont
        signalées en bleu. Au retour, cochez « Rendu » à côté de chaque pièce rendue, puis
        enregistrez.
    {/if}
</p>
<ul class="bo-participants">
    {#each liste as p (p.email)}
        <li class="bo-participant">
            <form
                method="POST"
                {action}
                use:enhance={() => {
                    envoiConfie = p.email;
                    return async ({ update }) => {
                        await update({ reset: false });
                        envoiConfie = null;
                    };
                }}
            >
                <input type="hidden" name="cle" value={cle} />
                <input type="hidden" name="email" value={p.email} />
                <p class="bo-participant-nom">{nomPersonne(p)}</p>
                <div class="bo-pieces">
                    {#each pieces as { piece, libelle } (piece)}
                        {@const demandee = !!p.demande[piece]}
                        <div class="bo-piece-groupe" class:rendue={!!p.rendu[piece]}>
                            {#if piece === "tailleCombi"}
                                <label class="bo-piece" class:demandee>
                                    <span>{libelle}{p.demande[piece] ? ` (demandée : ${p.demande[piece]})` : ""}</span>
                                    <select name={piece}>
                                        <option value="">—</option>
                                        {#each tailles as t (t)}
                                            <option value={t} selected={(p.confie[piece] || "") === t}>{t}</option>
                                        {/each}
                                    </select>
                                </label>
                            {:else if numeros[piece]?.length}
                                {@const actuel = p.confie[piece] ?? ""}
                                <label class="bo-piece" class:demandee>
                                    <span>{libelle}</span>
                                    <select name={piece}>
                                        <option value="">—</option>
                                        {#if actuel && !numeros[piece].includes(actuel)}
                                            <option value={actuel} selected>{actuel}</option>
                                        {/if}
                                        {#each numeros[piece] as n (n)}
                                            {@const autre = pris(piece, n, p)}
                                            <option value={n} selected={actuel === n} disabled={!!autre}>
                                                {n}{autre ? ` (${court(autre)})` : ""}
                                            </option>
                                        {/each}
                                    </select>
                                </label>
                            {:else}
                                <label class="bo-piece bo-piece-case" class:demandee>
                                    <input type="checkbox" name={piece} value="oui" checked={!!p.confie[piece]} />
                                    <span>{libelle}</span>
                                </label>
                            {/if}
                            <!-- « Rendu » : proposé une fois la pièce confiée et enregistrée -->
                            {#if p.confie[piece]}
                                <label class="bo-piece-retour">
                                    <input
                                        type="checkbox"
                                        name="rendu_{piece}"
                                        value="oui"
                                        checked={!!p.rendu[piece]}
                                    />
                                    Rendu
                                </label>
                            {/if}
                        </div>
                    {/each}
                </div>
                <div class="bo-participant-actions">
                    <button type="submit" class="bouton plein bo-petit-bouton" disabled={envoiConfie === p.email}>
                        {envoiConfie === p.email ? "Enregistrement…" : "Enregistrer"}
                    </button>
                    {#if resultat?.email === p.email}
                        {#if resultat.ok}
                            <span class="bo-ok" role="status">Enregistré</span>
                        {:else if resultat.erreur}
                            <span class="bo-erreur" role="alert">{resultat.erreur}</span>
                        {/if}
                    {/if}
                </div>
            </form>
        </li>
    {/each}
</ul>
