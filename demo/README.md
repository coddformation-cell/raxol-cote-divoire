# Démo RAXOL Côte d'Ivoire

Démonstration du futur site : site public en français et en anglais, e-catalogue, comptes clients et espace de l'équipe.

    npm install
    npm run dev

- **Site** : `#/`. Menu plein écran, activités, solutions, services, marques, documentation, actualités, FAQ, contact.
- **Catalogue** : `#/catalogue`. **Compte client** : `#/connexion`, `#/inscription`, `#/compte`.
- **Équipe** : `#/equipe`. Trois boutons ouvrent directement chaque rôle. Les comptes factices sont dans `src/lib/comptes-demo.ts`.

| Rôle | Voit |
| --- | --- |
| Secrétariat | ventes, commandes, messages, livraisons |
| Gestionnaire | la même chose, plus les comptes clients |
| PDG | tout, plus les chiffres et les exports |

- **Réel** : noms, prix et photos du relevé public (`npm run donnees` régénère `public/catalogue.json`). Une partie des photos vient directement de raxol-cotedivoire.com.
- **Fictif** : ventes et stocks. Tout reste dans le navigateur (`localStorage`), sans serveur. Les contrôles d'accès sont donc une simulation : le vrai site devra les refaire côté serveur.
- **Textes** : couples `[français, anglais]` dans `src/lib/contenu.ts` et dans les pages. L'espace équipe est en français seulement.
- **3D** : tout est modélisé en code (`src/three/`). Les vignettes de `public/rendus/` se régénèrent avec `node scripts/recevoir-rendus.mjs` et `src/dev/rendus.ts`.
- **Film d’ouverture** : `public/film/`, calculé en 3D (`src/dev/film.ts`), éclairé par de vrais décors photographiés (`@pmndrs/assets`, CC0), puis assemblé avec `scripts/film.mjs` (mode d’emploi en tête du fichier).
- La structure s'inspire de hifi-filter.com. Aucun texte, image, logo ou code n'en vient.

En ligne : https://coddformation-cell.github.io/raxol-cote-divoire/demo/ (publiée à chaque envoi sur `main`, par `.github/workflows/pages.yml`).
