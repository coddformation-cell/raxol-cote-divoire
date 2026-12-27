import { useState, type FormEvent } from 'react'
import { ACTIVITES, ARTICLES, CONTACT, FAQ, GROUPES, MARQUES, SERVICES, SOLUTIONS, TYPES, selection, type Activite, type Service, type Solution } from '../lib/contenu'
import { useT, type T } from '../lib/i18n'
import { aller, versCatalogue } from '../lib/route'
import { envoyerMessage, type Produit } from '../lib/store'
import { exporterTarif } from '../lib/exports'
import { useCompte } from '../lib/compte'
import { Hero, PlusInfos, Triple } from '../ui/Cadre'
import { Carte } from '../ui/Produits'
import Icone from '../ui/Icones'
import Scene3D from '../ui/Scene3D'
type P = { cat: Produit[] }

const Vignettes = ({ l, base }: { l: { slug: string; nom: T; img: string }[]; base: string }) => { const t = useT(); return <ul className="vignettes">{l.map((a) => <li key={a.slug}><a href={`#/${base}/${a.slug}`}><img src={a.img} alt="" loading="lazy" /><strong>{t(a.nom)}</strong></a></li>)}</ul> }

export function Activites() {
  const t = useT()
  return <main><Hero titre={t(['Activités', 'Activities'])} clair><Scene3D jeu="activites" choisir={(i) => { const a = ACTIVITES.find((x) => x.z === i); if (a) aller('activites/' + a.slug) }} label={t(['Maquette : port, chantier, mine, plantation, garage et route', 'Model: port, building site, mine, plantation, garage and road'])} /></Hero>
    <div className="intro"><p>{t(["Chaque métier use ses machines à sa façon. Touchez une zone de la maquette ou choisissez votre activité pour voir ce qu'il lui faut.", 'Every trade wears its machines in its own way. Touch an area of the model or pick your activity to see what it needs.'])}</p></div>
    {GROUPES.map((g, i) => <section className="groupe" key={i}><h2>{t(g)}</h2><Vignettes base="activites" l={ACTIVITES.filter((a) => a.groupe === i).map((a) => ({ ...a, img: `/rendus/activites-${a.z}.webp` }))} /></section>)}
    <PlusInfos /><Triple actif="solutions" /></main>
}
export function Solutions() {
  const t = useT()
  return <main><Hero titre="Solutions" clair><Scene3D jeu="solutions" choisir={(i) => { const a = SOLUTIONS.find((x) => x.z === i); if (a) aller('solutions/' + a.slug) }} label={t(['Atelier ouvert montrant six circuits de la machine', 'Open workshop showing six machine circuits'])} /></Hero>
    <div className="intro"><p>{t(["Une machine, six circuits à protéger. Touchez un poste de l'atelier pour l'ouvrir.", 'One machine, six circuits to protect. Touch a workshop bay to open it.'])}</p></div>
    <section className="groupe"><h2>{t(['Par circuit', 'By circuit'])}</h2><Vignettes base="solutions" l={SOLUTIONS.map((a) => ({ ...a, img: `/rendus/solutions-${a.z}.webp` }))} /></section>
    <PlusInfos /><Triple actif="activites" /></main>
}
export function Services() {
  const t = useT()
  return <main><Hero titre="Services" photo="/photos/usine.webp" /><div className="intro"><p>{t(["Vendre un produit ne suffit pas. Voici ce que nous faisons autour.", 'Selling a product is not enough. Here is what we do around it.'])}</p></div>
    <section className="groupe"><Vignettes base="services" l={SERVICES.map((a) => ({ ...a, img: a.photo }))} /></section><PlusInfos /><Triple actif="activites" /></main>
}
const Bande = ({ l, lien }: { l: Produit[]; lien: string }) => { const t = useT(); return l.length ? <section className="bande"><div className="bande-tete"><h2>{t(['Dans le catalogue', 'In the catalogue'])}</h2><a href={lien}>{t(['Tout voir', 'See all'])}</a></div><div className="cartes">{l.map((p) => <Carte key={p.id} p={p} />)}</div><p className="note">{t(['La compatibilité avec votre machine reste à confirmer avec notre équipe.', 'Please confirm with our team that a product fits your machine.'])}</p></section> : null }

export function PageActivite({ a, cat }: P & { a: Activite }) {
  const t = useT()
  const sols = a.besoins.map(([s]) => SOLUTIONS.find((x) => x.slug === s)!)
  return <main><Hero titre={t(a.nom)} photo={a.photo} fil={[[t(['Activités', 'Activities']), '#/activites'], [t(a.court)]]} />
    <section className="centre"><h2>{t(a.titre)}</h2><p>{t(a.texte)}</p></section>
    <div className="grande-scene"><Scene3D key={a.slug} jeu="activites" fixe={a.z} label={t(a.nom)} /></div>
    {a.besoins.map(([, x], i) => <section className="rangee" key={i}><img src={`/rendus/solutions-${sols[i].z}.webp`} alt="" loading="lazy" /><div><h2>{t(sols[i].titre)}</h2><p>{t(x)}</p><a className="btn" href={'#/solutions/' + sols[i].slug}>{t(['Découvrir', 'Discover'])}</a></div></section>)}
    <Bande l={sols.flatMap((s) => selection(cat, s.garde, 2)).slice(0, 4)} lien={versCatalogue(sols[0].type)} />
    <PlusInfos /><Triple actif="activites" /></main>
}
export function PageSolution({ s, cat }: P & { s: Solution }) {
  const t = useT()
  const [o, setO] = useState(0)
  const pour = ACTIVITES.filter((a) => a.besoins.some(([x]) => x === s.slug))
  return <main><Hero titre={t(s.nom)} photo={`/rendus/solutions-${s.z}.webp`} fil={[['Solutions', '#/solutions'], [t(s.nom)]]} />
    <section className="centre geant"><h2>{t(s.titre)}</h2><p>{t(s.texte)}</p></section>
    <section className="schema"><Scene3D key={s.slug} jeu="solutions" fixe={s.z} label={t(s.titre)} />
      <ul>{s.points.map(([n, x], i) => <li key={i} className={o === i ? 'ouvert' : ''}><button aria-expanded={o === i} onClick={() => setO(i)}>{t(n)}</button><div inert={o !== i}><p>{t(x)}</p></div></li>)}</ul></section>
    <Bande l={selection(cat, s.garde, 4)} lien={versCatalogue(s.type)} />
    {pour.length > 0 && <section className="groupe"><h2>{t(['Pour quels métiers ?', 'For which trades?'])}</h2><Vignettes base="activites" l={pour.map((a) => ({ ...a, img: `/rendus/activites-${a.z}.webp` }))} /></section>}
    <PlusInfos /><Triple actif="solutions" /></main>
}
export function PageService({ s }: { s: Service }) {
  const t = useT()
  return <main><Hero titre={t(s.nom)} photo={s.photo} fil={[['Services', '#/services'], [t(s.nom)]]} />
    <section className="centre geant"><h2>{t(s.titre)}</h2><p>{t(s.texte)}</p><a className="btn" href={s.bouton[1]}>{t(s.bouton[0])}</a></section>
    <section className="duo">{s.suite.map(([n, x], i) => <div key={i}><h3>{t(n)}</h3><p>{t(x)}</p></div>)}</section>
    <PlusInfos /><Triple actif="services" /></main>
}
export function Entreprise({ cat }: P) {
  const t = useT()
  return <main><Hero titre={t(['Qui sommes-nous ?', 'Who we are'])} photo="/photos/route.webp" fil={[['Raxol', '#/'], [t(['Qui sommes-nous ?', 'Who we are'])]]} />
    <section className="centre geant"><h2>{t(['Un partenaire de confiance', 'A trusted partner'])}</h2><p>{t(["RAXOL Côte d'Ivoire est distributeur agréé de RAXOL International. Depuis Abidjan, nous fournissons huiles, filtres et liquides aux particuliers, aux garages et aux entreprises.", "RAXOL Côte d'Ivoire is an authorised distributor of RAXOL International. From Abidjan we supply oils, filters and fluids to motorists, garages and companies."])}</p></section>
    <section className="rangee"><img src="/photos/moteur.webp" alt="" /><div><h2>{t([`${cat.length || 890} références`, `${cat.length || 890} references`])}</h2><p>{t(['Des huiles moteur aux filtres hydrauliques, le catalogue couvre la voiture, le camion et l’engin de chantier.', 'From engine oils to hydraulic filters, the catalogue covers cars, trucks and construction machinery.'])}</p><a className="btn" href="#/catalogue">{t(['Ouvrir le catalogue', 'Open the catalogue'])}</a></div></section>
    <section className="rangee"><img src="/photos/chantier.webp" alt="" /><div><h2>{t(['Six métiers servis', 'Six trades served'])}</h2><p>{t(['Chantier, mine, agriculture, port, transport et garage : chaque activité a sa page et ses produits.', 'Construction, mining, agriculture, port, transport and garage: each activity has its own page and products.'])}</p><a className="btn" href="#/activites">{t(['Voir les activités', 'See the activities'])}</a></div></section>
    <PlusInfos /><Triple actif="services" /></main>
}
export function Marques({ cat }: P) {
  const t = useT()
  return <main><Hero titre={t(['Nos marques', 'Our brands'])} photo="/photos/usine.webp" fil={[['Raxol', '#/entreprise'], [t(['Nos marques', 'Our brands'])]]} />
    <section className="marques">{MARQUES.map((m) => { const n = cat.filter((p) => p.marque === m.cle).length; return <a key={m.cle} href={versCatalogue('', m.cle)}><h2>{m.nom}</h2><p>{t(m.texte)}</p><span>{t([`${n} référence${n > 1 ? 's' : ''}`, `${n} reference${n > 1 ? 's' : ''}`])}</span></a> })}</section><PlusInfos /></main>
}
export function Documentation({ cat }: P) {
  const t = useT()
  const [etat, setEtat] = useState('')
  const tele = async (k: string) => {
    setEtat(t(['Préparation du fichier…', 'Preparing the file…']))
    try { await exporterTarif(t(TYPES[k]), cat.filter((p) => p.type === k), [t(['Produit', 'Product']), t(['Marque', 'Brand']), t(['Prix (CFA)', 'Price (CFA)'])]); setEtat(t(['Fichier téléchargé.', 'File downloaded.'])) } catch { setEtat(t(["Le fichier n'a pas pu être créé. Réessayez.", 'The file could not be created. Try again.'])) }
  }
  const z: Record<string, number> = { Huiles: 1, 'Filtres à huile': 0, 'Filtres à gasoil': 3, 'Filtres à air': 4, 'Filtres hydrauliques': 2, 'Liquides de refroidissement': 5, 'Autres références': 0 }
  return <main><Hero titre="Documentation" photo="/photos/moteur.webp" /><div className="intro"><p>{t(['Une liste de prix par famille de produits, à consulter ou à télécharger en Excel.', 'One price list per product family, to view online or download as Excel.'])}</p></div>
    <section className="groupe"><h2>{t(['Listes de prix', 'Price lists'])}</h2><ul className="brochures">{Object.keys(TYPES).map((k) => <li key={k}><div className="couverture"><img src={`/rendus/solutions-${z[k]}.webp`} alt="" loading="lazy" /><b>raxol</b><i>{t(TYPES[k])}</i></div><strong>{t(TYPES[k])}</strong><div className="br-actions"><span>{t([`${cat.filter((p) => p.type === k).length} références`, `${cat.filter((p) => p.type === k).length} references`])}</span><a href={versCatalogue(k)} aria-label={t(['Consulter ' + TYPES[k][0], 'View ' + TYPES[k][1]])}><Icone n="oeil" /></a><button onClick={() => tele(k)} disabled={!cat.length} aria-label={t(['Télécharger ' + TYPES[k][0], 'Download ' + TYPES[k][1]])}><Icone n="telecharger" /></button></div></li>)}</ul><p className="note" role="status">{etat}</p></section><PlusInfos /></main>
}
export function Actualites() {
  const t = useT()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const tags = [...new Set(ARTICLES.map((a) => a.tag[0]))]
  const l = ARTICLES.filter((a) => (!tag || a.tag[0] === tag) && t(a.titre).toLowerCase().includes(q.toLowerCase().trim()))
  return <main><Hero titre={t(['Actualités', 'News'])} photo="/photos/usine.webp" />
    <div className="journal"><div className="articles">{l.map((a) => <article key={a.slug}><a href={'#/actualites/' + a.slug} tabIndex={-1} aria-hidden="true"><img src={a.photo} alt="" loading="lazy" /></a><span className="tag">{t(a.tag)}</span><h2><a href={'#/actualites/' + a.slug}>{t(a.titre)}</a></h2><p>{t(a.chapeau)}</p></article>)}{!l.length && <p>{t(['Aucun article ne correspond. Essayez un autre mot.', 'No article matches. Try another word.'])}</p>}</div>
      <aside><h3>{t(['Recherche', 'Search'])}</h3><input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t(['Chercher un article', 'Search articles'])} placeholder={t(['Mot du titre…', 'Word in the title…'])} /><h3>{t(['Catégories', 'Categories'])}</h3><div className="puces"><button aria-pressed={!tag} onClick={() => setTag('')}>{t(['Toutes', 'All'])}</button>{tags.map((x) => <button key={x} aria-pressed={tag === x} onClick={() => setTag(x)}>{t(ARTICLES.find((a) => a.tag[0] === x)!.tag)}</button>)}</div></aside></div></main>
}
export function PageArticle({ slug, cat }: P & { slug: string }) {
  const t = useT()
  const a = ARTICLES.find((x) => x.slug === slug)
  if (!a) return <Introuvable />
  return <main><Hero titre={t(['Actualités', 'News'])} photo={a.photo} fil={[[t(['Actualités', 'News']), '#/actualites'], [t(a.tag)]]} />
    <article className="article"><h2>{t(a.titre)}</h2><p className="chapeau">{t(a.chapeau)}</p>{a.corps.map(([n, x], i) => <section key={i}><h3>{t(n)}</h3><p>{t(x)}</p></section>)}</article>
    <Bande l={selection(cat, (p) => p.type === a.type, 4)} lien={versCatalogue(a.type)} /></main>
}
export function Faq() {
  const t = useT()
  return <main><Hero titre={t(['Questions fréquentes', 'FAQ'])} photo="/photos/route.webp" /><section className="faq">{FAQ.map(([q, r], i) => <details key={i} open={!i}><summary>{t(q)}<Icone n="bas" /></summary><p>{t(r)}</p></details>)}</section><PlusInfos /></main>
}
export function Mentions() {
  const t = useT()
  return <main><Hero titre={t(['Données et mentions', 'Data and legal'])} photo="/photos/usine.webp" /><article className="article"><h2>{t(['Site de démonstration', 'Demonstration site'])}</h2>
    <section><h3>{t(['Ce qui est vrai', 'What is real'])}</h3><p>{t(["Les noms, prix et photos de produits viennent du relevé public de la boutique RAXOL Côte d'Ivoire.", "Product names, prices and photos come from the public RAXOL Côte d'Ivoire shop."])}</p></section>
    <section><h3>{t(['Ce qui est fictif', 'What is fictional'])}</h3><p>{t(['Les ventes, les clients et les niveaux de stock.', 'Sales, customers and stock levels.'])}</p></section>
    <section><h3>{t(['Vos informations', 'Your information'])}</h3><p>{t(["Comptes et commandes restent dans ce navigateur, rien n'est envoyé à un serveur. Utilisez des informations inventées pour essayer. Les mentions légales officielles seront à fournir par l'entreprise.", 'Accounts and orders stay in this browser and nothing is sent to a server. Use made-up details to try it. The company will need to supply the official legal notice.'])}</p></section></article></main>
}
export function Introuvable() {
  const t = useT()
  return <main><Hero titre={t(['Page introuvable', 'Page not found'])} photo="/photos/route.webp" /><section className="centre"><p>{t(["Cette adresse n'existe pas ou a changé.", 'This address does not exist or has changed.'])}</p><a className="btn" href="#/">{t(["Retour à l'accueil", 'Back to home'])}</a></section></main>
}

export function Etapes({ n, total }: { n: number; total: number }) { const t = useT(); return <ol className="etapes" aria-label={t([`Étape ${n} sur ${total}`, `Step ${n} of ${total}`])}>{Array.from({ length: total }, (_, i) => <li key={i} className={i + 1 <= n ? 'fait' : ''} aria-current={i + 1 === n ? 'step' : undefined}>{i + 1}</li>)}</ol> }

export function Contact() {
  const t = useT(), { client } = useCompte()
  const [n, setN] = useState(1)
  const [d, setD] = useState({ prenom: client?.prenom ?? '', nom: client?.nom ?? '', societe: client?.societe ?? '', tel: client?.tel ?? '', email: client?.email ?? '', profil: '', activite: '', sujet: '', texte: '' })
  const c = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  const suite = (e: FormEvent) => {
    e.preventDefault()
    if (n < 3) return setN(n + 1)
    envoyerMessage({ nom: `${d.prenom} ${d.nom}`.trim() + (d.societe && ', ' + d.societe), email: d.email, tel: d.tel, sujet: d.sujet, texte: d.texte + (d.profil && `\n(${[d.profil, d.activite].filter(Boolean).join(', ')})`) })
    setN(4)
  }
  const profils: T[] = [['Particulier', 'Private customer'], ['Garage ou atelier', 'Garage or workshop'], ['Revendeur', 'Reseller'], ['Entreprise', 'Company']]
  const sujets: T[] = [['Trouver une référence', 'Find a reference'], ['Demander un prix', 'Ask for a price'], ['Suivre une commande', 'Follow an order'], ['Autre demande', 'Something else']]
  const choix = (k: 'profil' | 'activite' | 'sujet', l: T[]) => <div className="choix">{l.map((x) => <label key={x[0]}><input type="radio" name={k} required={k !== 'activite'} checked={d[k] === x[0]} onChange={() => setD({ ...d, [k]: x[0] })} /><span>{t(x)}</span></label>)}</div>
  return <main><Hero titre={t(['Nous contacter', 'Contact us'])} photo="/photos/usine.webp" />
    <section className="coord"><div className="coord-jaune"><p>{t(["Joindre l'équipe à Abidjan :", 'Reach the team in Abidjan:'])}</p>{CONTACT.tels.map((x) => <a key={x} href={'tel:' + x.replace(/ /g, '')}>{x}</a>)}</div><a className="coord-mail" href={'mailto:' + CONTACT.email}><Icone n="mail" t={30} />{CONTACT.email}</a><div className="coord-faq"><h2>FAQ</h2><p>{t(['Votre question a peut-être déjà sa réponse.', 'Your question may already have an answer.'])}</p><a className="btn" href="#/faq">{t(['Lire les réponses', 'Read the answers'])}</a></div></section>
    <section className="contact-form"><h2>{t(['Écrivez-nous', 'Write to us'])}</h2>{n < 4 && <Etapes n={n} total={3} />}
      {n === 4 ? <div className="centre" role="status"><h3>{t(['Message envoyé', 'Message sent'])}</h3><p>{t(['Votre demande est arrivée dans le secrétariat de la démonstration.', 'Your request has reached the office of this demonstration.'])}</p><a className="btn" href="#/">{t(["Retour à l'accueil", 'Back to home'])}</a></div> : <form className="form" onSubmit={suite} key={n}>
        {n === 1 && <><label>{t(['Prénom', 'First name'])}<input required maxLength={60} autoComplete="given-name" {...c('prenom')} /></label><label>{t(['Nom', 'Last name'])}<input required maxLength={60} autoComplete="family-name" {...c('nom')} /></label><label>{t(['Téléphone', 'Phone'])}<input required type="tel" pattern="[\+0-9 \(\)\.\-]{8,20}" autoComplete="tel" {...c('tel')} /></label><label>E-mail<input required type="email" autoComplete="email" {...c('email')} /></label><label className="l2">{t(['Entreprise (facultatif)', 'Company (optional)'])}<input maxLength={80} autoComplete="organization" {...c('societe')} /></label></>}
        {n === 2 && <><fieldset className="l2"><legend>{t(['Vous êtes', 'You are'])}</legend>{choix('profil', profils)}</fieldset><fieldset className="l2"><legend>{t(['Votre activité (facultatif)', 'Your activity (optional)'])}</legend>{choix('activite', ACTIVITES.map((a) => a.nom))}</fieldset></>}
        {n === 3 && <><fieldset className="l2"><legend>{t(['Votre demande', 'Your request'])}</legend>{choix('sujet', sujets)}</fieldset><label className="l2">Message<textarea required rows={6} maxLength={1500} {...c('texte')} /></label></>}
        <div className="form-bas l2">{n > 1 && <button type="button" className="btn contour" onClick={() => setN(n - 1)}>{t(['Retour', 'Back'])}</button>}<button className="btn">{n < 3 ? t(['Continuer', 'Continue']) : t(['Envoyer le message', 'Send the message'])}</button></div></form>}
    </section></main>
}
