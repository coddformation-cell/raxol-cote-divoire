import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from 'react'
import { ACTIVITES, CONTACT, GROUPES, SERVICES, SOLUTIONS, TYPES } from '../lib/contenu'
import { changerLangue, useLangue, useT, type T } from '../lib/i18n'
import { useCompte } from '../lib/compte'
import { ouvrirPanier, usePanier } from '../lib/panier'
import { aller, versCatalogue } from '../lib/route'
import { cfa, chercher, type Produit } from '../lib/store'
import Icone from './Icones'

export type Volet = 'menu' | 'langue' | 'recherche' | null

/** Fenêtre plein écran : <dialog> gère la touche Échap et garde le clavier à l'intérieur. */
function PleinEcran({ ouvert, fermer, nom, classe, children }: { ouvert: boolean; fermer: () => void; nom: string; classe: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = r.current!
    if (ouvert && !d.open) { d.showModal(); d.querySelector<HTMLInputElement>('input[type=search]')?.focus() }
    if (!ouvert && d.open) d.close()
  }, [ouvert])
  return <dialog ref={r} className={'plein ' + classe} aria-label={nom} onClose={fermer} data-lenis-prevent>{ouvert && children}</dialog>
}
export const Logo = ({ ton }: { ton: 'blanc' | 'noir' | 'mono' }) => <img className="logo" src={`/rendus/logo-${ton}.png`} alt="RAXOL Côte d'Ivoire" width="1284" height="580" />

export function Entete({ volet, setVolet, cat, sombre, nu }: { volet: Volet; setVolet: Dispatch<SetStateAction<Volet>>; cat: Produit[]; sombre: boolean; nu?: boolean }) {
  const t = useT(), l = useLangue(), { client, equipe } = useCompte(), { lignes } = usePanier()
  const fermer = () => setVolet(null)
  const n = lignes.reduce((s, x) => s + x.qte, 0)
  const compte: T = client ? [`Mon compte, ${client.prenom}`, `My account, ${client.prenom}`] : equipe ? [`Espace gestion, ${equipe.nom}`, `Staff area, ${equipe.nom}`] : ['Se connecter ou créer un compte', 'Sign in or create an account']
  return (
    <>
      {!nu && <header className={'tete' + (sombre ? ' sur-photo' : '')}>
        <a href="#/" className="tete-logo"><Logo ton={sombre ? 'blanc' : 'noir'} /></a>
        <div className="tete-outils">
          <button onClick={() => setVolet('langue')} aria-label={t(['Choisir la langue, français', 'Choose language, English'])}><b>{l.toUpperCase()}</b></button>
          <button onClick={() => setVolet('recherche')} aria-label={t(['Rechercher', 'Search'])}><Icone n="loupe" /></button>
          <a href={client ? '#/compte' : equipe ? '#/gestion' : '#/connexion'} aria-label={t(compte)} title={t(compte)} className={client || equipe ? 'connecte' : ''}><Icone n="compte" /></a>
          <button onClick={() => ouvrirPanier(true)} aria-label={t([`Ma commande, ${n} article(s)`, `My order, ${n} item(s)`])}><Icone n="panier" />{n > 0 && <i>{n}</i>}</button>
        </div>
      </header>}
      <button className="burger" onClick={() => setVolet('menu')} aria-label={t(['Ouvrir le menu', 'Open the menu'])} aria-haspopup="dialog"><span /><span /><span /></button>
      <PleinEcran ouvert={volet === 'menu'} fermer={() => setVolet((x) => (x === 'menu' ? null : x))} nom="Menu" classe="menu"><Menu fermer={fermer} /></PleinEcran>
      <PleinEcran ouvert={volet === 'langue'} fermer={() => setVolet((x) => (x === 'langue' ? null : x))} nom={t(['Langue', 'Language'])} classe="langue">
        <a href="#/" className="tete-logo" onClick={fermer}><Logo ton="noir" /></a><Fermer f={fermer} />
        <div className="langue-choix"><h2>{t(['Choisissez votre langue', 'Choose your language'])}</h2>
          <div>{([['fr', 'FR', 'Français'], ['en', 'EN', 'English']] as const).map(([c, s, nom]) => <button key={c} lang={c} aria-pressed={l === c} onClick={() => { changerLangue(c); fermer() }}><b>{s}</b>{nom}</button>)}</div></div>
      </PleinEcran>
      <PleinEcran ouvert={volet === 'recherche'} fermer={() => setVolet((x) => (x === 'recherche' ? null : x))} nom={t(['Recherche', 'Search'])} classe="recherche-plein">
        <a href="#/" className="tete-logo" onClick={fermer}><Logo ton="noir" /></a><Fermer f={fermer} />
        <div className="rp-corps"><div><h2>{t(['Recherche', 'Search'])}</h2><p>{t(['Vous cherchez un filtre, une huile, une marque ?', 'Looking for a filter, an oil, a brand?'])}</p><Recherche cat={cat} apres={fermer} />
          <h3>{t(['Familles de produits', 'Product families'])}</h3><ul className="puces">{Object.entries(TYPES).map(([k, v]) => <li key={k}><a href={versCatalogue(k)} onClick={fermer}>{t(v)}</a></li>)}</ul></div>
          <BlocCatalogue clic={fermer} /></div>
      </PleinEcran>
    </>
  )
}
const Fermer = ({ f }: { f: () => void }) => { const t = useT(); return <button className="burger croix" onClick={f} aria-label={t(['Fermer', 'Close'])}><Icone n="fermer" t={26} /></button> }

export function BlocCatalogue({ clic, court }: { clic?: () => void; court?: boolean }) {
  const t = useT()
  return <a className="bloc-cat" href="#/catalogue" onClick={clic}><span><strong>E-catalogue</strong>{!court && <em>{t(['Un filtre, une huile, une marque ?', 'A filter, an oil, a brand?'])}</em>}</span></a>
}

/** Champ de recherche avec propositions pendant la frappe. */
export function Recherche({ cat, apres }: { cat: Produit[]; apres?: () => void }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const s = useMemo(() => (q.trim().length > 1 ? chercher(cat, q).slice(0, 5) : []), [cat, q])
  const partir = (e: FormEvent) => { e.preventDefault(); aller(versCatalogue('', q.trim()).slice(2)); setOuvert(false); apres?.() }
  return <form className="champ-rech" role="search" onSubmit={partir} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOuvert(false) }}>
    <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setOuvert(true) }} onFocus={() => setOuvert(true)} aria-label={t(['Référence, nom ou marque', 'Reference, name or brand'])} placeholder={t(['Référence, nom, marque…', 'Reference, name, brand…'])} autoComplete="off" />
    <button aria-label={t(['Rechercher', 'Search'])}><Icone n="loupe" /></button>
    {ouvert && q.trim().length > 1 && <ul>{s.map((p) => <li key={p.id}><a href={'#/produit/' + p.id} onClick={() => { setOuvert(false); apres?.() }}><span>{p.nom}</span><span>{cfa(p.prix)}</span></a></li>)}{!s.length && <li className="rien">{t(['Aucune référence trouvée. Appelez-nous, nous la cherchons.', 'No reference found. Call us and we will look for it.'])}</li>}</ul>}
  </form>
}

type Sous = 'raxol' | 'activites' | 'solutions' | 'services'
function Menu({ fermer }: { fermer: () => void }) {
  const t = useT()
  const [sous, setSous] = useState<Sous | null>(null)
  const [vu, setVu] = useState<Sous>('raxol')
  const [groupe, setGroupe] = useState(0)
  const retour = useRef<HTMLButtonElement>(null)
  const ouvrir = (s: Sous) => { setVu(s); setSous(s); requestAnimationFrame(() => retour.current?.focus({ preventScroll: true })) }
  const grands: [T, Sous | string][] = [[['Raxol', 'Raxol'], 'raxol'], [['Activités', 'Activities'], 'activites'], [['Solutions', 'Solutions'], 'solutions'], [['Services', 'Services'], 'services'], [['Contact', 'Contact'], '#/contact']]
  const titre: Record<Sous, T> = { raxol: ['Raxol', 'Raxol'], activites: ['Activités', 'Activities'], solutions: ['Solutions', 'Solutions'], services: ['Services', 'Services'] }
  return <>
    <Fermer f={fermer} />
    <div className="menu-gauche" onClick={(e) => { if ((e.target as Element).closest('a')) fermer() }}>
      <div className="menu-racine" inert={!!sous}>
        <a href="#/" className="tete-logo"><Logo ton="noir" /></a>
        <ul className="grands">{grands.map(([n, c]) => <li key={c}>{c.startsWith('#') ? <a href={c}>{t(n)}</a> : <button onClick={() => ouvrir(c as Sous)}>{t(n)}</button>}</li>)}</ul>
        <ul className="petits"><li><a href="#/documentation">Documentation</a></li><li><a href="#/actualites">{t(['Actualités', 'News'])}</a></li><li><a href="#/connexion">{t(['Connexion', 'Sign in'])}</a></li></ul>
      </div>
      <div className={'menu-sous' + (sous ? ' ouvert' : '')} inert={!sous}>
        <button className="revenir" ref={retour} onClick={() => setSous(null)}><Icone n="gauche" t={18} />{t(['Revenir', 'Back'])}</button>
        <h2>{t(titre[vu])}</h2>
        {vu === 'raxol' && <ul className="liens">{([['#/', ['Accueil', 'Home']], ['#/entreprise', ['Qui sommes-nous ?', 'Who we are']], ['#/marques', ['Nos marques', 'Our brands']], ['#/faq', ['Questions fréquentes', 'FAQ']]] as [string, T][]).map(([h, n]) => <li key={h}><a href={h}>{t(n)}</a></li>)}</ul>}
        {vu === 'services' && <ul className="liens">{SERVICES.map((s) => <li key={s.slug}><a href={'#/services/' + s.slug}>{t(s.nom)}</a></li>)}</ul>}
        {vu === 'activites' && <><div className="onglets" role="group" aria-label={t(['Type d’activité', 'Type of activity'])}>{GROUPES.map((g, i) => <button key={i} aria-pressed={groupe === i} onClick={() => setGroupe(i)}>{t(g)}</button>)}</div>
          <ul className="ronds">{ACTIVITES.filter((a) => a.groupe === groupe).map((a) => <li key={a.slug}><a href={'#/activites/' + a.slug}><span><Icone n={a.icone} t={34} /></span>{t(a.nom)}</a></li>)}</ul><p className="tout"><a href="#/activites">{t(['Voir toutes les activités', 'See all activities'])}</a></p></>}
        {vu === 'solutions' && <><ul className="ronds">{SOLUTIONS.map((a) => <li key={a.slug}><a href={'#/solutions/' + a.slug}><span><Icone n={a.icone} t={34} /></span>{t(a.nom)}</a></li>)}</ul><p className="tout"><a href="#/solutions">{t(['Voir toutes les solutions', 'See all solutions'])}</a></p></>}
      </div>
    </div>
    <div className="menu-droite">
      <BlocCatalogue clic={fermer} />
      <a href="#/activites" onClick={fermer} className="tuile"><span>{t(['Découvrez nos', 'Discover our'])}<strong>{t(['activités', 'activities'])}</strong></span><img src="/rendus/activites-ensemble.webp" alt="" /></a>
      <a href="#/solutions" onClick={fermer} className="tuile"><span>{t(['Découvrez nos', 'Discover our'])}<strong>solutions</strong></span><img src="/rendus/solutions-ensemble.webp" alt="" /></a>
    </div>
  </>
}

export function PlusInfos() {
  const t = useT()
  return <section className="plus-infos"><h2>{t(["Plus d'informations", 'More information'])}</h2><p>{t(["Vous n'avez pas trouvé ce que vous cherchez ?", "Can't find the information you need?"])}</p>
    <div><a href="#/documentation"><Icone n="doc" /><span>Documentation</span></a><a href="#/contact"><Icone n="tel" /><span>{t(['Nous contacter', 'Contact us'])}</span></a></div></section>
}
export function Triple({ actif }: { actif: 'activites' | 'solutions' | 'services' }) {
  const t = useT()
  const [vu, setVu] = useState(actif)
  const l: ['activites' | 'solutions' | 'services', T, string][] = [['activites', ['Nos activités', 'Our activities'], '/rendus/activites-1.webp'], ['solutions', ['Nos solutions', 'Our solutions'], '/rendus/solutions-0.webp'], ['services', ['Nos services', 'Our services'], '/photos/moteur.webp']]
  return <section className="triple"><div className="triple-img">{l.map(([k, , i]) => <img key={k} src={i} alt="" loading="lazy" className={vu === k ? 'vu' : ''} />)}</div>
    <ul>{l.map(([k, n]) => <li key={k}><a href={'#/' + k} className={vu === k ? 'vu' : ''} onMouseEnter={() => setVu(k)} onFocus={() => setVu(k)}>{t(n)}</a></li>)}</ul></section>
}
export function Pied() {
  const t = useT()
  const col: [T, [string, T][]][] = [
    [['Raxol', 'Raxol'], [['#/entreprise', ['Qui sommes-nous ?', 'Who we are']], ['#/marques', ['Nos marques', 'Our brands']], ['#/actualites', ['Actualités', 'News']]]],
    [['Votre compte', 'Your account'], [['#/connexion', ['Connexion', 'Sign in']], ['#/inscription', ['Créer un compte', 'Create an account']], ['#/equipe', ['Accès équipe', 'Team access']]]],
    [['Ressources', 'Resources'], [['#/catalogue', ['E-catalogue', 'E-catalogue']], ['#/documentation', ['Documentation', 'Documentation']], ['#/faq', ['Questions fréquentes', 'FAQ']]]],
  ]
  return <footer className="pied">
    <div className="pied-logo"><a href="#/"><Logo ton="noir" /></a></div>
    <div className="pied-col">{col.map(([n, l]) => <div key={n[0]}><h2>{t(n)}</h2><ul>{l.map(([h, x]) => <li key={h}><a href={h}>{t(x)}</a></li>)}</ul></div>)}</div>
    <div className="pied-actions"><a href="#/contact">{t(['Nous contacter', 'Contact us'])}</a><a href={'tel:' + CONTACT.tels[0].replace(/ /g, '')} aria-label={t(['Appeler', 'Call'])}><Icone n="tel" /></a><a href={'mailto:' + CONTACT.email} aria-label={t(['Écrire un e-mail', 'Send an email'])}><Icone n="mail" /></a></div>
    <div className="pied-bas"><span>{t(['Démonstration : ventes et stocks fictifs.', 'Demonstration: sales and stock are fictional.'])}</span><a href="#/mentions">{t(['Données et mentions', 'Data and legal'])}</a><b>RAXOL Côte d'Ivoire © {new Date().getFullYear()}</b></div>
  </footer>
}

/** Bandeau photo commun aux pages intérieures, avec fil d'Ariane accolé en bas. */
export function Hero({ titre, photo, fil, clair, children }: { titre: string; photo?: string; fil?: [string, string?][]; clair?: boolean; children?: ReactNode }) {
  return <section className={'hero' + (clair ? ' clair' : '')}>{photo && <img className="hero-photo" src={photo} alt="" />}{children}<h1>{titre}</h1>
    {fil && <nav className="fil" aria-label="Breadcrumb">{fil.map(([n, h]) => h ? <a key={n} href={h}>{n}</a> : <span key={n} aria-current="page">{n}</span>)}</nav>}</section>
}
