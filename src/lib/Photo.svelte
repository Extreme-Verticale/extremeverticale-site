<script lang="ts">
    // Photo responsive : le navigateur choisit le format (AVIF, puis WebP, sinon JPEG)
    // et la largeur adaptée à l'écran, parmi celles produites par `npm run photos`.
    import media from "./media.json";

    type Props = {
        nom: string;
        alt: string;
        /** Largeur affichée, pour que le navigateur choisisse la bonne taille. */
        sizes: string;
        class?: string;
        position?: string;
        loading?: "lazy" | "eager";
        /** "high" pour la photo visible dès l'ouverture de la page. */
        fetchpriority?: "high" | "low" | "auto";
    };
    let {
        nom,
        alt,
        sizes,
        class: classe,
        position,
        loading = "lazy",
        fetchpriority = "auto",
    }: Props = $props();

    const infos = $derived((media as Record<string, (typeof media)[keyof typeof media]>)[nom]);
    // ?v=… : empreinte de l'original, change quand la photo est remplacée (cache navigateur long).
    const url = (l: number, ext: string) =>
        `/media/${nom}-${l}.${ext}` + ("v" in infos ? `?v=${infos.v}` : "");
    const srcset = (ext: string) =>
        infos.largeurs.map((l) => `${url(l, ext)} ${l}w`).join(", ");
    const defaut = $derived(infos.largeurs[Math.min(1, infos.largeurs.length - 1)]);
</script>

<picture class="photo-cadre">
    <source type="image/avif" srcset={srcset("avif")} {sizes} />
    <source type="image/webp" srcset={srcset("webp")} {sizes} />
    <img
        class={classe}
        src={url(defaut, "jpg")}
        srcset={srcset("jpg")}
        {sizes}
        {alt}
        width={infos.largeur}
        height={infos.hauteur}
        {loading}
        {fetchpriority}
        decoding={fetchpriority === "high" ? "sync" : "async"}
        style:object-position={position}
    />
</picture>
