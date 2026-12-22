<script lang="ts">
    // Champs d'un événement (onglet « Evenements ») : création et modification dans l'espace encadrant.
    type Valeurs = {
        nom: string;
        date: string; // AAAA-MM-JJ
        activite: string;
        lieu: string;
        niveau: string;
        places: string;
        encadrant: string;
        commentaire: string;
        commentairePublic: string;
        autoLimite: boolean;
        inscription: boolean;
        affichePublic: boolean;
        reserveEncadrants: boolean;
    };
    let {
        valeurs = null,
        activites,
        encadrants = [],
        nomEncadrant,
    }: {
        valeurs?: Partial<Valeurs> | null;
        activites: string[];
        encadrants?: string[];
        nomEncadrant: string;
    } = $props();
    // Encadrants déjà notés (« Jean Dupont, Marie Martin ») ; à la création : la personne connectée.
    const choisis = $derived(
        (valeurs ? (valeurs.encadrant ?? "") : nomEncadrant)
            .split(",")
            .map((n) => n.trim())
            .filter(Boolean),
    );
    const egal = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" }) === 0;
    // Cases : les encadrants du club, plus la personne connectée si elle n'y figure pas.
    const liste = $derived(
        [...encadrants, ...(encadrants.some((n) => egal(n, nomEncadrant)) ? [] : [nomEncadrant])].filter(Boolean),
    );
    // Noms notés qui ne sont pas dans la liste : gardés dans « Autres encadrants ».
    const autres = $derived(choisis.filter((n) => !liste.some((l) => egal(l, n))).join(", "));
    // Une activité déjà notée hors liste (ex. « Bloc ») reste proposée à la modification.
    const listeActivites = $derived(
        valeurs?.activite && !activites.includes(valeurs.activite) ? [...activites, valeurs.activite] : activites,
    );
    // « Page d'accueil » et « encadrants uniquement » s'excluent : cocher l'une décoche l'autre.
    const exclure = (e: Event, autre: string) => {
        const c = e.currentTarget as HTMLInputElement;
        const a = c.form?.elements.namedItem(autre);
        if (c.checked && a instanceof HTMLInputElement) a.checked = false;
    };
</script>

<label class="bo-champ bo-champ-large">
    <span>Nom de l’événement *</span>
    <input name="nom" required maxlength="100" value={valeurs?.nom ?? ""} placeholder="Ex. : Canyon de Trou Blanc" />
</label>
<label class="bo-case bo-champ-large">
    <input type="checkbox" name="inscription" value="oui" checked={valeurs ? valeurs.inscription : true} />
    Nécessite de s’inscrire pour participer
</label>
<label class="bo-case bo-champ-large">
    <input type="checkbox" name="affichePublic" value="oui" checked={!!valeurs?.affichePublic} onchange={(e) => exclure(e, "reserveEncadrants")} />
    Afficher sur la page d’accueil du site (visible par tout le monde)
</label>
<label class="bo-case bo-champ-large">
    <input type="checkbox" name="reserveEncadrants" value="oui" checked={!!valeurs?.reserveEncadrants} onchange={(e) => exclure(e, "affichePublic")} />
    Événement visible uniquement par les encadrants
</label>
<label class="bo-champ">
    <span>Date *</span>
    <input name="date" type="date" required value={valeurs?.date ?? ""} />
</label>
<label class="bo-champ">
    <span>Activité *</span>
    <select name="activite" required>
        <option value="" disabled selected={!valeurs?.activite}>Choisir…</option>
        {#each listeActivites as a (a)}
            <option value={a} selected={valeurs?.activite === a}>{a}</option>
        {/each}
    </select>
</label>
<label class="bo-champ">
    <span>Lieu</span>
    <input name="lieu" maxlength="100" value={valeurs?.lieu ?? ""} />
</label>
<label class="bo-champ">
    <span>Niveau min</span>
    <input name="niveau" maxlength="60" value={valeurs?.niveau ?? ""} placeholder="Ex. : Passeport jaune" />
</label>
<label class="bo-champ">
    <span>Nombre de places</span>
    <input name="places" type="number" min="1" max="999" inputmode="numeric" value={valeurs?.places ?? ""} />
</label>
<label class="bo-champ">
    <span>Limiter automatiquement les inscriptions</span>
    <select name="autoLimite">
        <option value="" selected={!valeurs?.autoLimite}>Non</option>
        <option value="oui" selected={!!valeurs?.autoLimite}>Oui (« Complet » une fois les places prises)</option>
    </select>
</label>
<fieldset class="bo-champ bo-champ-large bo-encadrants">
    <legend>Encadrants</legend>
    <div class="bo-encadrants-liste">
        {#each liste as n (n)}
            <label class="bo-piece">
                <input type="checkbox" name="encadrants" value={n} checked={choisis.some((c) => egal(c, n))} />
                {n}
            </label>
        {/each}
    </div>
    <label class="bo-encadrants-autres">
        <span>Autres encadrants (hors liste, séparés par des virgules)</span>
        <input name="encadrantsAutres" maxlength="200" value={autres} />
    </label>
</fieldset>
<label class="bo-champ bo-champ-large">
    <span>Commentaire public (affiché sur la page d’accueil du site)</span>
    <textarea name="commentairePublic" rows="3" maxlength="500" placeholder="Ex. : Ouvert aux débutants, inscription par l’espace membres"
        >{valeurs?.commentairePublic ?? ""}</textarea
    >
</label>
<label class="bo-champ bo-champ-large">
    <span>Commentaire pour membres uniquement (affiché uniquement aux adhérents)</span>
    <textarea name="commentaire" rows="3" maxlength="500" placeholder="Ex. : RV au parking à 7 h, prévoir le pique-nique"
        >{valeurs?.commentaire ?? ""}</textarea
    >
</label>
