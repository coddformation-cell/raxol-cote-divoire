import type { T } from './i18n'
import type { Produit } from './store'

export const CONTACT = { email: 'contact@raxol-cotedivoire.com', tels: ['+225 07 67 14 00 90', '+225 27 22 55 68 20', '+225 07 99 02 78 91'] }

export const TYPES: Record<string, T> = {
  Huiles: ['Huiles', 'Oils'],
  'Filtres à huile': ['Filtres à huile', 'Oil filters'],
  'Filtres à gasoil': ['Filtres à gasoil', 'Fuel filters'],
  'Filtres à air': ['Filtres à air', 'Air filters'],
  'Filtres hydrauliques': ['Filtres hydrauliques', 'Hydraulic filters'],
  'Liquides de refroidissement': ['Liquides de refroidissement', 'Coolants'],
  'Autres références': ['Autres références', 'Other references'],
}

/** z = place dans la maquette 3D (0 à 5), dans l'ordre de three/maquette.ts */
export type Solution = { slug: string; z: number; icone: string; nom: T; titre: T; texte: T; points: [T, T][]; type: string; garde: (p: Produit) => boolean }
export const SOLUTIONS: Solution[] = [
  {
    slug: 'moteur', z: 0, icone: 'moteur', nom: ['Moteur', 'Engine'], titre: ['Lubrification du moteur', 'Engine lubrication'],
    texte: ["L'huile forme un film entre les pièces en mouvement. Elle évacue aussi la chaleur et transporte les saletés jusqu'au filtre, qui les retient.", 'Oil forms a film between moving parts. It also carries heat away and takes dirt to the filter, which traps it.'],
    points: [
      [['La bonne viscosité', 'The right viscosity'], ["5W40, 10W40 ou 15W40 : l'indice conseillé par le constructeur figure dans le carnet d'entretien.", '5W40, 10W40 or 15W40: the grade recommended by the manufacturer is in the service book.']],
      [['Un filtre neuf à chaque vidange', 'A new filter at every oil change'], ["Garder l'ancien filtre, c'est mélanger une huile neuve à de l'huile usée.", 'Keeping the old filter means mixing fresh oil with used oil.']],
      [['Un niveau surveillé', 'A level you check'], ['Le contrôle se fait à la jauge, moteur arrêté et véhicule à plat.', 'Check it on the dipstick, engine off and vehicle on level ground.']],
    ],
    type: 'Filtres à huile', garde: (p) => p.type === 'Filtres à huile' || /5W40|10W40|15W40/.test(p.nom),
  },
  {
    slug: 'transmission', z: 1, icone: 'engrenage', nom: ['Transmission', 'Transmission'], titre: ['Boîtes et ponts', 'Gearboxes and axles'],
    texte: ["Les engrenages travaillent sous forte pression. Boîte automatique, boîte manuelle et pont demandent chacun une huile différente.", 'Gears work under heavy pressure. Automatic gearboxes, manual gearboxes and axles each need a different oil.'],
    points: [
      [['Boîte automatique', 'Automatic gearbox'], ["L'huile ATF lubrifie et transmet la pression qui fait passer les vitesses.", 'ATF lubricates and carries the pressure that shifts the gears.']],
      [['Double embrayage et CVT', 'Dual clutch and CVT'], ['Ces boîtes ont des huiles spécifiques. Une ATF classique ne convient pas toujours.', 'These gearboxes use specific fluids. A standard ATF is not always suitable.']],
      [['Boîte manuelle et pont', 'Manual gearbox and axle'], ['Une huile épaisse comme la 80W90 protège les dents des engrenages.', 'A thick oil such as 80W90 protects the gear teeth.']],
    ],
    type: 'Huiles', garde: (p) => p.type === 'Huiles' && /ATF|BOITE|PONT|80W90|DCT/.test(p.nom),
  },
  {
    slug: 'hydraulique', z: 2, icone: 'verin', nom: ['Hydraulique', 'Hydraulics'], titre: ['Circuits hydrauliques', 'Hydraulic circuits'],
    texte: ["Le vérin pousse grâce à l'huile. Une poussière invisible suffit à rayer une pompe ou à bloquer un distributeur.", 'Oil is what makes the cylinder push. A speck of dust too small to see can score a pump or jam a valve.'],
    points: [
      [['HYDRA 46, 68 ou 100', 'HYDRA 46, 68 or 100'], ["Le chiffre indique la viscosité. Il dépend de la machine et de la température de travail.", 'The number is the viscosity. It depends on the machine and its working temperature.']],
      [['Une huile propre', 'Clean oil'], ['Le filtre de retour arrête les particules avant le réservoir.', 'The return filter stops particles before they reach the tank.']],
      [['Des bidons fermés', 'Closed containers'], ["Une huile neuve se salit vite dans un fût resté ouvert sur le chantier.", 'New oil gets dirty fast in a drum left open on site.']],
    ],
    type: 'Filtres hydrauliques', garde: (p) => p.type === 'Filtres hydrauliques' || /HYDRA/.test(p.nom),
  },
  {
    slug: 'carburant', z: 3, icone: 'goutte', nom: ['Carburant', 'Fuel'], titre: ['Filtration du gasoil', 'Fuel filtration'],
    texte: ["L'eau et les impuretés du gasoil usent la pompe et les injecteurs. Le filtre les arrête avant le moteur.", 'Water and dirt in diesel wear out the pump and injectors. The filter stops them before the engine.'],
    points: [
      [['Préfiltre', 'Pre-filter'], ["Il sépare l'eau du gasoil. Elle se vide par le bas du filtre.", 'It separates water from the diesel. You drain it from the bottom.']],
      [['Filtre fin', 'Fine filter'], ['Il retient les particules les plus petites, juste avant la pompe.', 'It holds back the smallest particles, just before the pump.']],
      [['Cuve de chantier', 'Site tank'], ["Filtrer aussi à la cuve évite de salir toutes les machines d'un coup.", 'Filtering at the tank too keeps one bad load from reaching every machine.']],
    ],
    type: 'Filtres à gasoil', garde: (p) => p.type === 'Filtres à gasoil',
  },
  {
    slug: 'air', z: 4, icone: 'air', nom: ['Air', 'Air'], titre: ["Filtration de l'air", 'Air filtration'],
    texte: ["Un moteur diesel avale des milliers de litres d'air pour brûler un litre de gasoil. La poussière qui passe use les cylindres.", 'A diesel engine draws in thousands of litres of air to burn one litre of fuel. Any dust that gets through wears the cylinders.'],
    points: [
      [['Élément principal', 'Main element'], ["Il retient l'essentiel de la poussière et se change dès qu'il est colmaté.", 'It holds most of the dust and is replaced as soon as it clogs.']],
      [['Élément de sécurité', 'Safety element'], ["Il protège le moteur pendant le changement du premier filtre.", 'It protects the engine while the first filter is being changed.']],
      [['Saison sèche', 'Dry season'], ["Pendant l'harmattan, les filtres à air se contrôlent plus souvent.", 'During the harmattan, check air filters more often.']],
    ],
    type: 'Filtres à air', garde: (p) => p.type === 'Filtres à air',
  },
  {
    slug: 'refroidissement', z: 5, icone: 'thermo', nom: ['Refroidissement', 'Cooling'], titre: ['Circuit de refroidissement', 'Cooling circuit'],
    texte: ["Le liquide emporte la chaleur du moteur vers le radiateur. Il protège aussi le circuit de la rouille, ce que l'eau seule ne fait pas.", 'Coolant carries engine heat to the radiator. It also protects the circuit from rust, which plain water does not.'],
    points: [
      [['Du liquide, pas de l’eau', 'Coolant, not water'], ["L'eau du robinet laisse du calcaire et fait rouiller les conduits.", 'Tap water leaves limescale and rusts the pipes.']],
      [['Pas de mélange', 'No mixing'], ['Deux liquides différents peuvent former un dépôt. En cas de doute, on vidange.', 'Two different coolants can form a deposit. If in doubt, drain the circuit.']],
      [['Moteur froid', 'Cold engine'], ["Le bouchon s'ouvre uniquement moteur froid, le circuit est sous pression.", 'Only open the cap when the engine is cold: the circuit is under pressure.']],
    ],
    type: 'Liquides de refroidissement', garde: (p) => p.type === 'Liquides de refroidissement',
  },
]

export type Activite = { slug: string; z: number; icone: string; groupe: 0 | 1; photo: string; nom: T; court: T; titre: T; texte: T; besoins: [string, T][] }
export const GROUPES: T[] = [['Sur le terrain', 'In the field'], ['Transport et atelier', 'Transport and workshop']]
export const ACTIVITES: Activite[] = [
  {
    slug: 'chantier', z: 1, icone: 'pelle', groupe: 0, photo: '/photos/chantier.webp', nom: ['Chantier et BTP', 'Construction'], court: ['Chantier', 'Construction'],
    titre: ['Garder les engins au travail', 'Keep your machines working'],
    texte: ["Pelles, grues et chargeuses tournent toute la journée dans la poussière. Un arrêt bloque le reste de l'équipe.", 'Excavators, cranes and loaders run all day in the dust. One breakdown holds up the whole crew.'],
    besoins: [['hydraulique', ["Bras, godet et flèche dépendent d'une huile hydraulique propre.", 'Arm, bucket and boom all depend on clean hydraulic oil.']], ['air', ['Le terrassement soulève une poussière fine qui colmate vite les filtres.', 'Earthworks raise fine dust that clogs filters quickly.']], ['carburant', ['Le gasoil livré en fût ou en cuve doit être filtré avant les injecteurs.', 'Diesel delivered in drums or tanks must be filtered before the injectors.']]],
  },
  {
    slug: 'mine', z: 2, icone: 'pioche', groupe: 0, photo: '/rendus/activites-2.webp', nom: ['Mines et carrières', 'Mining and quarrying'], court: ['Mine', 'Mining'],
    titre: ['Tenir face à la poussière', 'Stand up to the dust'],
    texte: ['Les tombereaux et les concasseurs travaillent dans un air chargé de particules dures. La filtration y compte autant que le carburant.', 'Dump trucks and crushers work in air full of hard particles. Filtration matters as much as fuel.'],
    besoins: [['air', ["C'est la première protection du moteur sur une carrière.", 'It is the first line of defence for an engine in a quarry.']], ['moteur', ["Un moteur très chargé chauffe davantage, et l'huile vieillit plus vite.", 'A heavily loaded engine runs hotter, and its oil ages faster.']], ['hydraulique', ['Les vérins de benne soulèvent des charges énormes à chaque rotation.', 'Tipper cylinders lift huge loads on every trip.']]],
  },
  {
    slug: 'agriculture', z: 3, icone: 'tracteur', groupe: 0, photo: '/rendus/activites-3.webp', nom: ['Agriculture et plantations', 'Agriculture and plantations'], court: ['Agriculture', 'Agriculture'],
    titre: ['Prêt pour la récolte', 'Ready for harvest'],
    texte: ["Tracteurs et motopompes travaillent souvent loin du garage. L'entretien se prépare avant la saison.", 'Tractors and pumps often work far from the workshop. Servicing is best planned before the season.'],
    besoins: [['moteur', ["Une vidange avant la saison évite l'arrêt en pleine récolte.", 'An oil change before the season avoids a stop in mid-harvest.']], ['carburant', ["Le gasoil stocké longtemps prend l'eau. Le filtre la sépare.", 'Diesel stored for a long time takes on water. The filter separates it.']], ['refroidissement', ['Par forte chaleur, le radiateur travaille à pleine charge.', 'In high heat the radiator works at full load.']]],
  },
  {
    slug: 'port', z: 0, icone: 'ancre', groupe: 1, photo: '/rendus/activites-0.webp', nom: ['Port et manutention', 'Port and handling'], court: ['Port', 'Port'],
    titre: ['Décharger sans attendre', 'Unload without waiting'],
    texte: ["Portiques, chariots et cavaliers s'enchaînent autour des navires. L'air marin attaque le métal et les circuits.", 'Gantries, forklifts and carriers work non-stop around the ships. Sea air attacks metal and circuits.'],
    besoins: [['hydraulique', ['Levage et direction passent par le même circuit hydraulique.', 'Lifting and steering share the same hydraulic circuit.']], ['transmission', ['Les chariots changent de sens sans arrêt, et la boîte chauffe.', 'Forklifts change direction constantly, and the gearbox heats up.']], ['moteur', ['Les longues heures au ralenti salissent l’huile.', 'Long hours idling make the oil dirty.']]],
  },
  {
    slug: 'transport', z: 5, icone: 'camion', groupe: 1, photo: '/photos/route.webp', nom: ['Transport routier', 'Road transport'], court: ['Transport', 'Transport'],
    titre: ['Faire durer les kilomètres', 'Make every kilometre last'],
    texte: ["Camions et cars parcourent de longues distances, souvent chargés. L'entretien régulier coûte moins cher qu'une panne au bord de la route.", 'Trucks and coaches cover long distances, often fully loaded. Regular servicing costs less than a roadside breakdown.'],
    besoins: [['carburant', ['Un gasoil bien filtré protège les injecteurs sur les longs trajets.', 'Well-filtered diesel protects the injectors on long trips.']], ['moteur', ['La 15W40 est courante sur les moteurs diesel de poids lourds.', '15W40 is common in heavy-duty diesel engines.']], ['transmission', ['Boîte et pont encaissent la charge à chaque démarrage.', 'Gearbox and axle take the load at every start.']]],
  },
  {
    slug: 'garage', z: 4, icone: 'cle', groupe: 1, photo: '/photos/moteur.webp', nom: ['Garages et ateliers', 'Garages and workshops'], court: ['Garage', 'Garage'],
    titre: ['La bonne référence du premier coup', 'The right reference, first time'],
    texte: ["Un garage reçoit toutes les marques. Trouver vite le bon filtre et la bonne huile fait gagner du temps sur chaque voiture.", 'A garage sees every make. Finding the right filter and oil quickly saves time on every car.'],
    besoins: [['moteur', ["L'huile et son filtre se changent ensemble.", 'Oil and filter are changed together.']], ['transmission', ['Boîtes automatiques, CVT et double embrayage ont chacune leur huile.', 'Automatic, CVT and dual clutch gearboxes each have their own oil.']], ['refroidissement', ['Un niveau qui baisse signale souvent une fuite.', 'A dropping level often points to a leak.']]],
  },
]

export type Service = { slug: string; icone: string; photo: string; nom: T; titre: T; texte: T; suite: [T, T][]; bouton: [T, string] }
export const SERVICES: Service[] = [
  {
    slug: 'tout-au-meme-endroit', icone: 'boite', photo: '/photos/moteur.webp', nom: ['Tout au même endroit', 'Everything in one place'], titre: ['Un seul fournisseur', 'One supplier'],
    texte: ["Huiles, filtres et liquides pour toutes vos machines, avec un seul interlocuteur à Abidjan.", 'Oils, filters and fluids for all your machines, with a single contact in Abidjan.'],
    suite: [[['Cinq marques', 'Five brands'], ['RAXOL, HIFI Filter, Fleetguard, STEP Filters et Lukoil sont réunis dans le même catalogue.', 'RAXOL, HIFI Filter, Fleetguard, STEP Filters and Lukoil all sit in the same catalogue.']], [['Du bidon au fût', 'From bottle to drum'], ['Les huiles existent en 1, 5, 20 et 200 litres selon la référence.', 'Oils come in 1, 5, 20 and 200 litres depending on the reference.']]],
    bouton: [['Voir les marques', 'See the brands'], '#/marques'],
  },
  {
    slug: 'stock', icone: 'stock', photo: '/photos/usine.webp', nom: ['Stock et disponibilité', 'Stock and availability'], titre: ['Savoir ce qui est en stock', 'Know what is in stock'],
    texte: ['Connecté à votre compte, vous voyez la quantité restante avant de commander.', 'Once signed in, you see the quantity left before you order.'],
    suite: [[['Mis à jour à chaque vente', 'Updated with every sale'], ["Quand le secrétariat enregistre une vente ou une livraison, le stock change aussitôt sur le site.", 'When the office records a sale or a delivery, the stock changes on the site straight away.']], [['Produit épuisé', 'Out of stock'], ["L'équipe est prévenue automatiquement et vous pouvez demander une date.", 'The team is alerted automatically and you can ask for a date.']]],
    bouton: [['Ouvrir le catalogue', 'Open the catalogue'], '#/catalogue'],
  },
  {
    slug: 'outils', icone: 'loupe', photo: '/photos/route.webp', nom: ['Recherche et catalogue', 'Search and catalogue'], titre: ['Trouver sans perdre de temps', 'Find it without losing time'],
    texte: ["Tapez une référence, même avec des espaces en trop. Le catalogue propose les produits pendant que vous écrivez.", 'Type a reference, even with stray spaces. The catalogue suggests products as you type.'],
    suite: [[['Par référence', 'By reference'], ['« lf 3460 » et « LF3460 » donnent le même résultat.', '“lf 3460” and “LF3460” give the same result.']], [['Listes de prix', 'Price lists'], ['Chaque famille de produits se télécharge en fichier Excel.', 'Every product family can be downloaded as an Excel file.']]],
    bouton: [['Voir la documentation', 'See the documentation'], '#/documentation'],
  },
  {
    slug: 'conseil', icone: 'casque', photo: '/photos/chantier.webp', nom: ['Conseil et support', 'Advice and support'], titre: ['Quelqu’un pour répondre', 'Someone to answer'],
    texte: ["Vous ne connaissez pas la référence ? Donnez-nous la marque, le modèle et le numéro inscrit sur l'ancien filtre.", 'Not sure of the reference? Give us the make, the model and the number printed on the old filter.'],
    suite: [[['Par téléphone', 'By phone'], ['Trois lignes pour joindre l’équipe à Abidjan.', 'Three lines to reach the team in Abidjan.']], [['Par message', 'By message'], ['Votre demande arrive directement au secrétariat.', 'Your request goes straight to the office.']]],
    bouton: [['Nous contacter', 'Contact us'], '#/contact'],
  },
  {
    slug: 'compte-client', icone: 'compte', photo: '/photos/moteur.webp', nom: ['Votre espace client', 'Your customer area'], titre: ['Commander depuis votre compte', 'Order from your account'],
    texte: ['Créez un compte pour commander en ligne et retrouver toutes vos demandes.', 'Create an account to order online and find all your requests in one place.'],
    suite: [[['Suivi des commandes', 'Order tracking'], ['Vous voyez si la commande est en attente ou déjà traitée.', 'You can see whether an order is waiting or already processed.']], [['Commander à nouveau', 'Order again'], ['Une ancienne commande se reprend en un clic.', 'Repeat a past order in one click.']]],
    bouton: [['Créer un compte', 'Create an account'], '#/inscription'],
  },
]

export type Article = { slug: string; tag: T; photo: string; titre: T; chapeau: T; corps: [T, T][]; type: string }
export const ARTICLES: Article[] = [
  {
    slug: 'choisir-viscosite', tag: ['Conseils', 'Advice'], photo: '/photos/moteur.webp', type: 'Huiles',
    titre: ['5W40, 10W40, 15W40 : que veulent dire ces chiffres ?', '5W40, 10W40, 15W40: what do the numbers mean?'],
    chapeau: ["Deux nombres suffisent à décrire comment une huile se comporte à froid et à chaud.", 'Two numbers are enough to describe how an oil behaves cold and hot.'],
    corps: [
      [['Le premier nombre, à froid', 'The first number, cold'], ["Il est suivi de la lettre W, pour winter, l'hiver. Plus il est petit, plus l'huile coule vite au démarrage et atteint tôt les pièces du haut moteur.", 'It is followed by a W, for winter. The smaller it is, the faster the oil flows at start-up and reaches the top of the engine.']],
      [['Le second, à chaud', 'The second, hot'], ["Il décrit l'épaisseur de l'huile quand le moteur est à température. Une 40 reste plus épaisse qu'une 30.", 'It describes how thick the oil is once the engine is warm. A 40 stays thicker than a 30.']],
      [['Laquelle choisir ?', 'Which one to choose?'], ["Celle que le constructeur indique dans le carnet d'entretien. Sans carnet, appelez-nous avec la marque, le modèle et l'année.", 'The one given by the manufacturer in the service book. No book? Call us with the make, model and year.']],
    ],
  },
  {
    slug: 'filtre-air-harmattan', tag: ['Conseils', 'Advice'], photo: '/photos/chantier.webp', type: 'Filtres à air',
    titre: ["Harmattan : l'air sec fatigue vos filtres", 'Harmattan: dry air is hard on your filters'],
    chapeau: ['La poussière du Sahara est très fine. Elle colmate un filtre à air plus vite que le reste de l’année.', 'Saharan dust is very fine. It clogs an air filter faster than at any other time of year.'],
    corps: [
      [['Les signes à surveiller', 'Signs to watch for'], ['Un moteur qui manque de puissance, une fumée noire ou une consommation qui monte peuvent venir d’un filtre bouché.', 'Loss of power, black smoke or rising fuel use can come from a clogged filter.']],
      [['Ne pas souffler trop fort', 'Go easy on the air gun'], ["L'air comprimé peut percer le papier. Un trou invisible laisse ensuite passer toute la poussière.", 'Compressed air can pierce the paper. A hole you cannot see then lets all the dust through.']],
      [['Quand le changer', 'When to replace it'], ["Suivez l'indicateur de colmatage de la machine, ou l'intervalle du constructeur, réduit en milieu poussiéreux.", 'Follow the machine’s restriction indicator, or the manufacturer’s interval, shortened in dusty conditions.']],
    ],
  },
  {
    slug: 'eau-dans-le-gasoil', tag: ['Produits', 'Products'], photo: '/photos/usine.webp', type: 'Filtres à gasoil',
    titre: ["De l'eau dans le gasoil, et après ?", 'Water in your diesel: what next?'],
    chapeau: ["Avec la chaleur et l'humidité, l'eau se dépose au fond des cuves et des réservoirs.", 'With heat and humidity, water settles at the bottom of tanks.'],
    corps: [
      [["D'où elle vient", 'Where it comes from'], ["L'air humide entre dans une cuve à moitié vide et se condense la nuit sur les parois.", 'Humid air enters a half-empty tank and condenses on the walls at night.']],
      [['Ce qu’elle abîme', 'What it damages'], ["Les injecteurs et la pompe sont lubrifiés par le gasoil lui-même. L'eau, elle, les raye et les rouille.", 'Injectors and pumps are lubricated by the diesel itself. Water scores and rusts them.']],
      [['Ce qui la retient', 'What holds it back'], ['Un préfiltre séparateur, vidé régulièrement, arrête l’eau avant le filtre principal.', 'A separator pre-filter, drained regularly, stops the water before the main filter.']],
    ],
  },
]

export const FAQ: [T, T][] = [
  [['Comment trouver le bon filtre ?', 'How do I find the right filter?'], ["Relevez le numéro inscrit sur l'ancien filtre et tapez-le dans la recherche. Si rien ne sort, appelez-nous avec la marque et le modèle de la machine.", 'Read the number printed on the old filter and type it in the search. If nothing comes up, call us with the make and model of the machine.']],
  [['Faut-il un compte pour commander ?', 'Do I need an account to order?'], ['Oui. Le catalogue et les prix sont ouverts à tous, mais le stock, la commande et le suivi demandent un compte gratuit.', 'Yes. The catalogue and prices are open to everyone, but stock, ordering and tracking need a free account.']],
  [['Comment payer ?', 'How do I pay?'], ["Le site ne prend pas de paiement en ligne. L'équipe confirme la commande et convient du règlement avec vous : espèces, mobile money, virement ou chèque.", 'The site takes no online payment. The team confirms the order and agrees payment with you: cash, mobile money, transfer or cheque.']],
  [['Que se passe-t-il après ma commande ?', 'What happens after I order?'], ['Le secrétariat la reçoit tout de suite et vous rappelle pour la confirmer. Son état change dans votre espace client.', 'The office receives it straight away and calls you to confirm. Its status changes in your customer area.']],
  [['Vendez-vous en gros volume ?', 'Do you sell in bulk?'], ['Plusieurs huiles existent en fût de 200 litres. Contactez-nous pour une demande régulière.', 'Several oils come in 200-litre drums. Contact us for regular supply.']],
]

export const MARQUES: { nom: string; cle: string; texte: T }[] = [
  { nom: 'RAXOL', cle: 'RAXOL', texte: ['Huiles moteur, boîte et hydrauliques, et liquides de refroidissement.', 'Engine, gearbox and hydraulic oils, and coolants.'] },
  { nom: 'HIFI Filter', cle: 'HIFI', texte: ['La plus grande part de nos filtres : air, huile, gasoil et hydraulique.', 'The largest part of our filters: air, oil, fuel and hydraulic.'] },
  { nom: 'STEP Filters', cle: 'STEP Filters', texte: ['Une large gamme de filtres pour engins et poids lourds.', 'A wide range of filters for machinery and trucks.'] },
  { nom: 'Fleetguard', cle: 'Fleetguard', texte: ['Des filtres pour moteurs diesel de forte puissance.', 'Filters for high-power diesel engines.'] },
  { nom: 'Lukoil', cle: 'Lukoil', texte: ['Un lubrifiant complète la gamme.', 'One lubricant completes the range.'] },
]
export const selection = (cat: Produit[], garde: (p: Produit) => boolean, n: number) => {
  const l = cat.filter(garde)
  return [...l.filter((p) => p.image && p.marque === 'RAXOL'), ...l.filter((p) => p.image && p.marque !== 'RAXOL'), ...l.filter((p) => !p.image)].slice(0, n)
}
