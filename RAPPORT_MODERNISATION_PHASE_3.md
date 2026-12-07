# Rapport de modernisation — Phase 3

Date : 7 décembre 2026  
Projet : reconstruction locale de la boutique RAXOL Côte d’Ivoire.

## Problèmes relevés

- La bannière de départ contenait déjà une accroche intégrée à la photo, doublée par le titre HTML du Hero.
- Les deux appels à l’action du Hero conduisaient à la même page de catalogue; « Découvrir Raxol » n’ouvrait aucune présentation.
- Le CSS ajoutait un panneau flouté et un trait jaune autour du texte du Hero, en plus de plusieurs bordures décoratives.
- À 768 px, la navigation supérieure dépassait visuellement de son conteneur.
- Des visuels produits externes étaient référencés vers des fichiers inexistants ou vers le visuel générique PrestaShop.

## Corrections réalisées

- Carrousel restaure avec 16 bannieres RAXOL originales et 4 photos Unsplash (20 visuels). Avance automatique toutes les 6 s; fleches et pause/reprise disponibles. Pause au survol, au focus ou onglet masque; prefers-reduced-motion desactive la lecture automatique. Texte deja imprime sur les bannieres, H1 accessible conserve.
- « Explorer le catalogue » ouvre le listing boutique. « Découvrir Raxol » mène à la section de présentation RAXOL sur la page d’accueil.
- Suppression du fond flouté et du trait jaune du Hero. Les accents jaunes restent réservés aux repères et actions.
- Ajustement des dimensions et des retours à la ligne du titre sur bureau; ajout de vraies icônes SVG de compte et panier sur mobile.
- Navigation tablette passée sur plusieurs lignes; contrôles réalisés à 390, 768 et 1 350 px sans débordement horizontal.
- Ajout d’une section « Selon votre activité » avec deux liens vers les catégories de poids lourds et d’équipements; la présentation RAXOL est repositionnée après les gammes et les marques.
- Ajout d’une entrée progressive discrète des sections via IntersectionObserver et d’un mouvement de mise en place du Hero. Les mouvements sont désactivés avec prefers-reduced-motion.
- Carrousel restaure avec 16 bannieres RAXOL originales et 4 photos Unsplash (20 visuels). Avance automatique toutes les 6 s; fleches et pause/reprise disponibles. Pause au survol, au focus ou onglet masque; prefers-reduced-motion desactive la lecture automatique. Texte deja imprime sur les bannieres, H1 accessible conserve.
- Photographies d’illustration téléchargées et optimisées en WebP :
  - moteur : [Tim Mossholder](https://unsplash.com/photos/close-up-photography-of-vehicle-engine-7jbs8DuQ4vc);
  - poids lourd sur route : [Nishat Samadzai](https://unsplash.com/photos/two-white-trucks-driving-on-a-highway-neCb34TcLEg);
  - installation industrielle : [Peter Herrmann](https://unsplash.com/photos/industrial-interior-with-pipes-and-machinery-atglB161N28);
  - engin de chantier : [Marek Studzinski](https://unsplash.com/photos/a-construction-site-with-an-excavator-in-the-foreground-TrM6AZ-rvqI).

Les pages photo indiquent une licence Unsplash standard; les conditions publiées autorisent l’usage commercial des images, sous réserve de leurs restrictions. Voir la [licence Unsplash](https://unsplash.com/license). Ces photos sont décoratives; les photos réelles des produits RAXOL et filtres du catalogue restent utilisées dans les cartes produit.

## Pages et parcours vérifiés

- Accueil sur bureau, tablette et mobile; carrousel restaure, fleches, pause/reprise, defilement temporise et lien de presentation.
- Catalogue et catégories, affichage de 12 produits, recherche « HYDRA », fiche produit et absence d’image distante.
- Compte/connexion, page « Mentions légales » (qui renvoie vers le site source faute de contenu public collecté).
- Ajout et retrait d’un article dans la sélection locale; panier revenu à vide après le contrôle.
- Menu mobile et icônes de compte/panier.
- Aucun message d’erreur JavaScript relevé pendant ces parcours.

## Audit des images du catalogue

Le fichier de catalogue contient 894 références. L’audit des URL uniques a contrôlé 862 visuels distants hors placeholder : 860 ont répondu en HTTP 2xx/3xx et deux en HTTP 404. Ces deux références utilisent le fallback accessible, car les fichiers sont absents du serveur source :

- /boutique/273-large_default/so6113.jpg
- /boutique/272-large_default/sa16355-22130223.jpg

Une autre fiche source utilise explicitement le placeholder PrestaShop. 181 références annoncées par le site source ne figurent pas dans les 894 fiches collectées; l’accès automatisé à ces pages est resté limité par une vérification 403. Aucune protection n’a été contournée.

## Mesures locales

Lighthouse sur http://127.0.0.1:4173/boutique/ le 7 décembre 2026 :

| Performance | Accessibilité | Bonnes pratiques | SEO |
|---:|---:|---:|---:|
| 85 | 100 | 100 | 100 |

FCP 1,2 s · LCP 4,2 s · CLS 0 · TBT 130 ms. Le rapport JSON est [lighthouse-phase3.json](lighthouse-phase3.json). Ces mesures décrivent le serveur local et peuvent varier selon la machine; elles ne sont pas une mesure de production.

## Vérification complémentaire avant publication

- Sur l’accueil public, la collecte visuelle montre 40 produits populaires et 40 meilleures ventes, puis un nouveau produit et une promotion. La copie n’en affichait que 10 et 8 dans les deux premières rangées; elle affiche maintenant les 40 entrées collectées pour chaque rangée.
- L’en-tête de bureau du site source présente un pictogramme de panier et le sélecteur XOF CFA. Le pictogramme est ajouté à la copie; le sélecteur indique son unique devise observable.
- Le numéro public +225 07 99 02 78 91 était absent de la copie. Il apparaît désormais dans les contacts du haut, la présentation et le pied de page.
- Le texte d’accueil de RAXOL sur les performances et la longévité des véhicules a été réintégré dans la présentation.

## Limites restantes

- Le backend original n’est pas disponible dans ce projet : authentification, création de compte, stocks, envoi de newsletter, livraison, paiement et création de commande ne peuvent pas être exécutés localement.
- Le panier local est une sélection de navigation, non le panier serveur PrestaShop.
- Les pages CMS secondaires renvoient au site officiel quand leur contenu n’a pas été collecté.
- Deux images source sont en 404 et 181 produits restent à vérifier via un export autorisé du catalogue.
- Le projet est un site statique sans étape de build configurée. node --check app.js a réussi; aucune suite de tests automatisés n’est présente.
- Le dossier ne contient pas de dépôt Git ni de remote GitHub; aucun commit ou publication n’a été fait.
