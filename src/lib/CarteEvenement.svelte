<script lang="ts">
    import { abregerNoms } from "#lib/noms.ts";
    // Carte d'un événement de l'onglet « Evenements », pour l'espace encadrant
    // (« Événements » et « Événements archivés »).
    type Evenement = {
        cle: string;
        date: string;
        dateTexte: string;
        nom: string;
        activite: string;
        lieu: string;
        niveau: string;
        places: string;
        encadrant: string;
        commentaire: string;
        inscription: boolean;
        reserveEncadrants: boolean;
        dateLimiteTexte: string;
        inscriptionsCloses: boolean;
        inscrits: number;
        participants: string[]; // « Prénom N. »
        typeMateriel?: "canyon" | "escalade" | null;
    };
    let { e, archive = false }: { e: Evenement; archive?: boolean } = $props();

    function dateCarte(iso: string) {
        const d = new Date(`${iso}T12:00:00`);
        if (Number.isNaN(d.getTime())) return { jour: "", mois: "", semaine: "" };
        return {
            jour: String(d.getDate()),
            mois: d.toLocaleDateString("fr-FR", { month: "short" }).replace(/\.$/, ""),
            semaine: d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(/\.$/, ""),
        };
    }
    const typeCarte = (activite: string) => {
        const a = activite.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return a.includes("canyon") ? "canyon" : a.includes("escalade") ? "escalade" : "autre";
    };
    const aujourdHui = new Date().toLocaleDateString("sv-SE", { timeZone: "Indian/Reunion" });
    const d = $derived(dateCarte(e.date));
</script>

<article class="bo-carte-sortie" data-type={typeCarte(e.activite)}>
    <div class="bo-carte-bandeau">
        <div class="bo-carte-date" aria-hidden="true">
            <span class="bo-carte-semaine">{d.semaine}</span>
            <span class="bo-carte-jour">{d.jour}</span>
            <span class="bo-carte-mois">{d.mois}</span>
            {#if archive && e.date}<span class="bo-carte-annee">{e.date.slice(0, 4)}</span>{/if}
        </div>
        {#if !archive && e.date && e.date < aujourdHui}<span class="bo-carte-statut bo-carte-passe">Passé</span>{/if}
    </div>
    <div class="bo-carte-corps">
        <p class="visuellement-cache">{e.dateTexte}</p>
        <div class="bo-carte-tete">
            {#if e.activite}<span class="bo-carte-activite">{e.activite}</span>{/if}
            <h3 class:bo-titre-clos={e.inscription && e.inscriptionsCloses}>{e.nom || e.lieu}</h3>
            {#if e.inscription && e.inscriptionsCloses}<span class="bo-carte-clos">Inscription clôturée</span>{/if}
            {#if e.reserveEncadrants}<span class="bo-reserve">Encadrants uniquement</span>{/if}
        </div>
        <dl class="bo-carte-infos">
            {#if e.lieu}
                <div>
                    <dt>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>Lieu
                    </dt>
                    <dd>{e.lieu}</dd>
                </div>
            {/if}
            {#if e.niveau}
                <div>
                    <dt>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z" /></svg>Niveau requis
                    </dt>
                    <dd>{e.niveau}</dd>
                </div>
            {/if}
            <div>
                <dt>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" /></svg>Inscrits
                </dt>
                <dd>
                    {#if e.inscription}
                        {e.inscrits}{e.places ? ` / ${e.places}` : ""}
                    {:else}
                        Sans inscription
                    {/if}
                </dd>
            </div>
            {#if e.inscription && e.dateLimiteTexte}
                <div>
                    <dt>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></svg>Inscription jusqu’au
                    </dt>
                    <dd>{e.dateLimiteTexte}</dd>
                </div>
            {/if}
            {#if e.encadrant}
                <div>
                    <dt>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></svg>Encadrant(s)
                    </dt>
                    <dd>{abregerNoms(e.encadrant)}</dd>
                </div>
            {/if}
        </dl>
        {#if e.commentaire}<p class="bo-carte-commentaire">{e.commentaire}</p>{/if}
        {#if e.inscription}
            <div class="bo-carte-demande bo-carte-participants">
                <span class="bo-carte-demande-titre">Participants{e.participants.length ? ` (${e.participants.length})` : ""}</span>
                {#if e.participants.length}
                    <ul>
                        {#each e.participants as nom, i (nom + i)}<li>{nom}</li>{/each}
                    </ul>
                {:else}
                    <span class="bo-carte-demande-vide">Aucun pour le moment</span>
                {/if}
            </div>
        {/if}
    </div>
    <div class="bo-carte-pied">
        <a class="bo-carte-bouton" href="/back-office/encadrant/gerer/{encodeURIComponent(e.cle)}"
            >Gérer l’événement</a
        >
        {#if e.typeMateriel && !archive}
            <a
                class="bo-carte-bouton"
                href="/back-office/encadrant/materiel?type={e.typeMateriel}&evenement={encodeURIComponent(e.cle)}"
                >Gérer le matériel</a
            >
        {/if}
    </div>
</article>
