# Site d'Extrême Verticale

Site du club d'escalade et de canyonisme, fait avec SvelteKit et hébergé sur Vercel.

## D'où viennent les contenus

| Contenu | Où le modifier |
|---|---|
| Sorties, actualités, horaires, tarifs | **Google Sheets** (feuilles `Sorties`, `Actualites`, `Horaires`, `Tarifs`) |
| Messages du formulaire de contact | Arrivent dans la feuille `Formulaire` |
| Présentation, activités, charte, liens | `src/lib/contenu.ts` |

La mise en place (feuilles, compte de service Google, Vercel, domaine) est décrite dans [CONFIGURATION.md](CONFIGURATION.md).

## Modifier le code

Toute modification envoyée sur la branche `main` de GitHub est mise en ligne automatiquement par Vercel.

## Travailler en local

```bash
npm install
cp .env.example .env   # puis remplir les valeurs (facultatif)
npm run dev
```
