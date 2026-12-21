<script lang="ts">
    import { enhance } from "$app/forms";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();
    let envoiConfie: string | null = $state(null);

    const dateCourte = (iso: string) => {
        const [a, m, j] = iso.split("-");
        return a && m && j ? `${j}/${m}/${a}` : iso;
    };
    const nomPersonne = (p: { prenom: string; nom: string; email: string }) =>
        `${p.prenom} ${p.nom}`.trim() || p.email;
</script>

<svelte:head>
    <title>Sortir du matériel · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Sortir du matériel</h1>

        <!-- 2. Sortir du matériel (colonnes « Confié – … » de « Log Événements ») -->
        <div class="bo-materiel bo-partie-haut">
            <h3>Sortir du matériel</h3>
            {#if data.evenements === null}
                <p class="bo-bientot">La liste des événements est momentanément indisponible.</p>
            {:else if data.evenements.length === 0}
                <p class="bo-bientot">Aucun événement avec inscription ces 14 derniers jours ni à venir.</p>
            {:else}
                <form method="GET" action="" class="bo-choix-evenement">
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

                {#if data.choisi}
                    {#if data.participants === null}
                        <p class="bo-bientot">Les inscriptions sont momentanément indisponibles.</p>
                    {:else if data.pieces.length === 0}
                        <p class="bo-bientot">Pas de matériel à sortir pour ce type d’activité.</p>
                    {:else if data.participants.length === 0}
                        <p class="bo-bientot">Personne n’est encore inscrit à cet événement.</p>
                    {:else}
                        <p class="bo-sortir-aide">
                            Cochez le matériel remis à chaque personne, puis enregistrez. Les pièces demandées sont
                            signalées en bleu. Au retour, cochez « Rendu » à côté de chaque pièce rendue, puis
                            enregistrez.
                        </p>
                        <ul class="bo-participants">
                            {#each data.participants as p (p.email)}
                                <li class="bo-participant">
                                    <form
                                        method="POST"
                                        action="?evenement={encodeURIComponent(data.choisi.cle)}&/confier"
                                        use:enhance={() => {
                                            envoiConfie = p.email;
                                            return async ({ update }) => {
                                                await update({ reset: false });
                                                envoiConfie = null;
                                            };
                                        }}
                                    >
                                        <input type="hidden" name="cle" value={data.choisi.cle} />
                                        <input type="hidden" name="email" value={p.email} />
                                        <p class="bo-participant-nom">{nomPersonne(p)}</p>
                                        <div class="bo-pieces">
                                            {#each data.pieces as { piece, libelle } (piece)}
                                                {@const demandee = !!p.demande[piece]}
                                                <div class="bo-piece-groupe" class:rendue={!!p.rendu[piece]}>
                                                    {#if piece === "tailleCombi"}
                                                        <label class="bo-piece" class:demandee>
                                                            <span>{libelle}{p.demande[piece] ? ` (demandée : ${p.demande[piece]})` : ""}</span>
                                                            <select name={piece}>
                                                                <option value="">—</option>
                                                                {#each data.tailles as t (t)}
                                                                    <option value={t} selected={(p.confie[piece] || "") === t}>{t}</option>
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
                                            {#if form?.confie?.email === p.email}
                                                {#if "ok" in form.confie}
                                                    <span class="bo-ok" role="status">Enregistré</span>
                                                {:else if "erreur" in form.confie}
                                                    <span class="bo-erreur" role="alert">{form.confie.erreur}</span>
                                                {/if}
                                            {/if}
                                        </div>
                                    </form>
                                </li>
                            {/each}
                        </ul>
                    {/if}
                {/if}
            {/if}
        </div>
    </div>
</section>
