<script lang="ts">
    import { enhance } from "$app/forms";
    import ChampsEvenement from "#lib/ChampsEvenement.svelte";
    import MaterielParticipants from "#lib/MaterielParticipants.svelte";
    import type { PageProps } from "./$types";

    let { data, form }: PageProps = $props();
    const e = $derived(data.evenement);
    const nomEncadrant = $derived(`${data.membre.prenom} ${data.membre.nom}`.trim());
    // Formulaire prérempli avec l'événement, ou avec la saisie refusée en cas d'erreur.
    const valeurs = $derived(
        form?.modification && "valeurs" in form.modification && form.modification.valeurs
            ? form.modification.valeurs
            : {
                  nom: e.nom,
                  date: e.date,
                  activite: e.activite,
                  lieu: e.lieu,
                  niveau: e.niveau,
                  places: e.places,
                  encadrant: e.encadrant,
                  commentaire: e.commentaire,
                  commentairePublic: e.commentairePublic,
                  autoLimite: e.autoLimite,
                  inscription: e.inscription,
              },
    );
    let envoiModification = $state(false);
    let envoiArchivage = $state(false);
    const nomPersonne = (p: { prenom: string; nom: string; email: string }) =>
        `${p.prenom} ${p.nom}`.trim() || p.email;
</script>

<svelte:head>
    <title>Gérer · {e.nom || e.lieu} · Extrême Verticale</title>
    <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="section bo-section">
    <div class="conteneur">
        <h1 class="visuellement-cache">Gérer l’événement « {e.nom || e.lieu} »</h1>

        <div class="bo-materiel bo-partie-haut">
            <div class="bo-entete-partie">
                <div class="bo-gerer-titre" data-type={/canyon/i.test(e.activite) ? "canyon" : /escalade/i.test(e.activite) ? "escalade" : "autre"}>
                    {#if e.activite}<span class="bo-carte-activite">{e.activite}</span>{/if}
                    <h2 class="bo-partie-titre">{e.nom || e.lieu}</h2>
                    {#if e.archive}<span class="bo-gerer-archive">Archivé</span>{/if}
                </div>
                <a class="bouton bo-petit-bouton bo-lien-archives" href={e.archive ? "/back-office/encadrant/archives" : "/back-office/encadrant"}
                    ><span aria-hidden="true">←</span> {e.archive ? "Événements archivés" : "Mon espace encadrant"}</a
                >
            </div>
            <p class="bo-sortir-aide">{e.dateTexte}{e.lieu ? ` · ${e.lieu}` : ""} · clé {e.cle}</p>
        </div>

        <!-- 1. Participants (et matériel pour l'escalade et le canyon) -->
        <div class="bo-materiel">
            <h3>Participants{data.participants?.length ? ` (${data.participants.length}${e.places ? ` / ${e.places}` : ""})` : ""}</h3>
            {#if !e.inscription}
                <p class="bo-bientot">Cet événement ne nécessite pas d’inscription&nbsp;: il n’a pas de participants inscrits.</p>
            {:else if data.participants === null}
                <p class="bo-bientot">Les inscriptions sont momentanément indisponibles.</p>
            {:else if data.participants.length === 0}
                <p class="bo-bientot">Personne n’est encore inscrit à cet événement.</p>
            {:else if data.pieces.length && data.materielGlobal}
                <ul class="bo-gerer-noms">
                    {#each data.participants as p (p.email)}<li>{nomPersonne(p)}</li>{/each}
                </ul>
                <a
                    class="bouton plein bo-petit-bouton bo-gerer-sortie"
                    href="/back-office/encadrant/materiel?type={data.type}&evenement={encodeURIComponent(e.cle)}"
                    >Gérer les sorties matériel <span aria-hidden="true">→</span></a
                >
            {:else if data.pieces.length}
                <MaterielParticipants
                    cle={e.cle}
                    liste={data.participants}
                    pieces={data.pieces}
                    tailles={data.tailles}
                    numeros={data.numeros}
                    action="?/confier"
                    resultat={form?.confie ?? null}
                />
            {:else}
                {#if data.materielReserve}
                    <p class="bo-bientot">
                        Le matériel de cet événement est géré par les encadrants {data.materielReserve}.
                    </p>
                {/if}
                <ul class="bo-gerer-noms">
                    {#each data.participants as p (p.email)}<li>{nomPersonne(p)}</li>{/each}
                </ul>
            {/if}
        </div>

        <!-- 2. Détails de l'événement, modifiables -->
        <div class="bo-materiel">
            <h3>Détails de l’événement</h3>
            {#if form?.modification && "ok" in form.modification}
                <p class="bo-message-ok" role="status">Les modifications sont enregistrées.</p>
            {/if}
            <form
                method="POST"
                action="?/modifier"
                class="bo-formulaire-evenement"
                use:enhance={() => {
                    envoiModification = true;
                    return async ({ update }) => {
                        await update({ reset: false });
                        envoiModification = false;
                    };
                }}
            >
                {#key valeurs}
                    <ChampsEvenement {valeurs} activites={data.activites} encadrants={data.encadrants} {nomEncadrant} />
                {/key}
                <div class="bo-champ-large bo-formulaire-actions">
                    <button type="submit" class="bouton plein" disabled={envoiModification}>
                        {envoiModification ? "Enregistrement…" : "Enregistrer les modifications"}
                    </button>
                    {#if form?.modification && "erreur" in form.modification}
                        <p class="bo-erreur" role="alert">{form.modification.erreur}</p>
                    {/if}
                </div>
            </form>
        </div>

        <!-- 3. Archivage (colonne « Archivé » de l'onglet « Evenements ») -->
        <div class="bo-materiel">
            <h3>Archivage</h3>
            <p class="bo-sortir-aide">
                {e.archive
                    ? "Cet événement est archivé : il n’apparaît plus sur le site. Vous pouvez le remettre en ligne."
                    : "Un événement archivé n’apparaît plus nulle part sur le site. Les inscriptions et le matériel restent enregistrés."}
            </p>
            <form
                method="POST"
                action="?/archiver"
                class="bo-formulaire-actions"
                use:enhance={({ cancel }) => {
                    if (!e.archive && !confirm("Archiver cet événement ? Il n’apparaîtra plus sur le site.")) {
                        cancel();
                        return;
                    }
                    envoiArchivage = true;
                    return async ({ update }) => {
                        await update({ reset: false });
                        envoiArchivage = false;
                    };
                }}
            >
                <input type="hidden" name="archive" value={e.archive ? "" : "oui"} />
                <button type="submit" class="bouton {e.archive ? 'plein' : 'bo-bouton-archiver'}" disabled={envoiArchivage}>
                    {envoiArchivage ? "Enregistrement…" : e.archive ? "Désarchiver l’événement" : "Archiver l’événement"}
                </button>
                {#if form?.archivage && "erreur" in form.archivage}
                    <p class="bo-erreur" role="alert">{form.archivage.erreur}</p>
                {:else if form?.archivage && "ok" in form.archivage}
                    <span class="bo-ok" role="status">{form.archivage.archive ? "Archivé" : "Remis en ligne"}</span>
                {/if}
            </form>
        </div>
    </div>
</section>
