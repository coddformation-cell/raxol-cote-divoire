# Boutique Raxol Côte d’Ivoire — reconstruction locale

Cette version reproduit la structure visible de la boutique PrestaShop à partir des pages publiques inspectées : en-tête et navigation, recherche, listes et fiches produits, pagination, favoris, aperçu rapide, panier local, compte, newsletter et pied de page.

## Lancer

Lancer `node serve.mjs`, puis ouvrir `http://127.0.0.1:4173/boutique/`. Le serveur de prévisualisation est intégré et le site n’a pas de dépendance runtime; `catalog-list.json` contient le relevé local.

## Données et ressources

- `catalog-list.json` contient 894 fiches relevées sur le catalogue et les modules d’accueil (nom, prix affiché, URL de fiche, catégorie implicite et image source). La page catalogue annonce 1 075 articles sur 90 pages; 181 références ne sont pas encore vérifiées.
- L’accueil reprend l’ordre observé des produits populaires, les meilleures ventes, le nouveau produit et la promotion. Les 16 visuels de carrousel et 12 images produits visibles sur la page publique ont été copiés dans `assets/reference/` depuis les ressources déjà chargées dans le navigateur.
- Les textes, descriptions, disponibilités et documents complémentaires n’ont été récupérés que lorsqu’ils étaient visibles pendant la collecte. Les fiches sans description affichent cette limite au lieu de fournir un texte inventé.
- Le logo du dossier fourni par l’utilisateur est repris dans `assets/logo-raxol-ci.jpeg`.
- Les autres URL d’images produits restent celles du site. Certaines affichent le visuel générique PrestaShop « Aucune image disponible »; les images non chargées ont un libellé de remplacement.

## Fonctionnement

- Recherche, tri, pagination, favoris, aperçus rapides et sélection de panier locale sont fonctionnels côté navigateur.
- Le panier local n’est pas le panier PrestaShop et ne crée pas de commande. Connexion, inscription, stocks en temps réel, newsletter, livraison et paiement exigent l’accès au backend d’origine; les pages concernées l’indiquent et proposent d’ouvrir le site source.
- Le menu reprend les catégories repérées sur les pages inspectées, mais toutes les sous-catégories et routes du site n’ont pas pu être vérifiées.

## Vérification et limites

- Le site de référence a été inspecté dans le navigateur sur bureau et téléphone, dont le catalogue et une fiche produit. L’image jointe par l’utilisateur est le logo de marque, utilisé dans l’en-tête; elle ne contient pas de consigne distincte.
- Playwright a vérifié la page d’accueil, le listing des 894 produits, les filtres de catégorie, la recherche, la pagination, une fiche directement adressée, ses onglets, le compteur du panier, la page de connexion, le formulaire d’inscription, le menu mobile et les vues 1 365 px, 768 px et 390 px. Aucun débordement horizontal ni erreur JavaScript n’a été relevé.
- Audit Lighthouse historique de la première phase, avant la refonte : rapport conservé dans lighthouse-final.json. Ses scores ne décrivent pas la version modernisée.
- Le catalogue comprend 894 références distinctes observées. Les tentatives d’accès automatisé ultérieures ont été bloquées par une page de vérification 403; aucune protection n’a été contournée.
- La couverture n’est donc pas exhaustive à ce stade : 181 références, plusieurs descriptions et leurs images, les pages CMS secondaires, et les états authentifiés demeurent à vérifier via un accès autorisé ou un export PrestaShop.


## Phase 2 — refonte visuelle

- Direction visuelle RAXOL : graphite, noir, surfaces claires et jaune-orangé; en-tête, navigation, pied de page, titres et boutons harmonisés.
- Accueil réorganisé autour d’un grand visuel RAXOL, des gammes, des produits observés, de l’entreprise et des appels à l’action.
- Cartes de catalogue, fiches produit et panier local modernisés. La galerie, les onglets, les quantités, l’ajout et le retrait de la sélection locale fonctionnent.
- Les 16 bannières PNG sont servies en WebP pour réduire le poids; les PNG originaux restent dans assets/reference/slides/ comme sources.
- Vérification manuelle dans le navigateur : accueil sur bureau et smartphone, catalogue, fiche HYDRA M100 20L, ajout/retrait au panier local. L’article d’essai a été retiré et le panier est vide.
- La copie locale ne peut toujours pas authentifier un client, envoyer la newsletter, connaître les stocks, créer une commande ni traiter un paiement. Les données non observées restent signalées; 181 références restent à vérifier. Audit Lighthouse local de la phase 2 (7 décembre 2026) : Performance 92, Accessibilité 100, Bonnes pratiques 100; SEO 100; FCP 1,2 s, LCP 3,3 s, CLS 0, TBT 50 ms. Rapport : lighthouse-phase2.json.


## Phase 3 — audit correctif

- Hero et appels à l’action corrigés; images d’illustration optimisées, animations adaptées à prefers-reduced-motion, navigation tablette réparée et fallback des images produit rendu accessible.
- Audit catalogue: 860/862 URL d’images distantes uniques répondent en HTTP 2xx/3xx; 2 sont en 404 à la source, 12 ressources locales existent.
- Audit Lighthouse local: Performance 85, Accessibilité 100, Bonnes pratiques 100, SEO 100. Détails, ressources et limites : [RAPPORT_MODERNISATION_PHASE_3.md](RAPPORT_MODERNISATION_PHASE_3.md).
- Le projet reste limité par les fonctions privées du backend Raxol et les 181 références non collectées.
