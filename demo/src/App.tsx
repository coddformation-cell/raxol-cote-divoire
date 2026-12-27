import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ACTIVITES, SERVICES, SOLUTIONS } from './lib/contenu'
import { useCompte } from './lib/compte'
import { useT, type T } from './lib/i18n'
import { usePanier } from './lib/panier'
import { aller, useRoute } from './lib/route'
import { chargerCatalogue, initialiser, type Produit } from './lib/store'
import { Entete, Pied, type Volet } from './ui/Cadre'
import { Tiroir } from './ui/Produits'
import { reduit } from './ui/Scene3D'
import Accueil from './pages/Accueil'
import Catalogue, { PageProduit } from './pages/Catalogue'
import { accueilRole, Connexion, Equipe, Inscription, MonCompte, Oubli } from './pages/Comptes'
import * as P from './pages/Pages'

const Gestion = lazy(() => import('./pages/Gestion'))
const TITRES: Record<string, T> = { '': ['Huiles et filtres', 'Oils and filters'], activites: ['Activités', 'Activities'], solutions: ['Solutions', 'Solutions'], services: ['Services', 'Services'], entreprise: ['Qui sommes-nous ?', 'Who we are'], marques: ['Nos marques', 'Our brands'], documentation: ['Documentation', 'Documentation'], actualites: ['Actualités', 'News'], faq: ['Questions fréquentes', 'FAQ'], contact: ['Contact', 'Contact'], catalogue: ['E-catalogue', 'E-catalogue'], produit: ['E-catalogue', 'E-catalogue'], connexion: ['Connexion', 'Sign in'], inscription: ['Créer un compte', 'Create an account'], 'mot-de-passe': ['Mot de passe oublié', 'Forgot password'], equipe: ['Accès équipe', 'Team access'], compte: ['Mon compte', 'My account'], gestion: ['Espace gestion', 'Staff area'], mentions: ['Données et mentions', 'Data and legal'] }
const SEULES = ['connexion', 'inscription', 'mot-de-passe', 'equipe', 'gestion']

export default function App() {
  const t = useT(), { page, id } = useRoute(), { client, equipe } = useCompte(), { ouvert, lignes } = usePanier()
  const [cat, setCat] = useState<Produit[]>([])
  const [erreur, setErreur] = useState(false)
  const [volet, setVolet] = useState<Volet>(null)
  const [charge, setCharge] = useState(() => !reduit() && !SEULES.includes(page))
  const lenis = useRef<Lenis | null>(null)
  const seule = SEULES.includes(page)
  useEffect(() => { chargerCatalogue().then((c) => { setCat(c); initialiser(c) }).catch(() => setErreur(true)) }, [])

  // Défilement souple sur le site, normal dans l'espace gestion
  useEffect(() => {
    if (seule || reduit()) return
    const l = new Lenis()
    lenis.current = l
    l.on('scroll', ScrollTrigger.update)
    const tic = (x: number) => l.raf(x * 1000)
    gsap.ticker.add(tic)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tic); l.destroy(); lenis.current = null }
  }, [seule])
  useEffect(() => { if (volet || ouvert) lenis.current?.stop(); else lenis.current?.start() }, [volet, ouvert])
  useEffect(() => { if (lenis.current) { lenis.current.resize(); lenis.current.scrollTo(0, { immediate: true, force: true }) } else scrollTo(0, 0) }, [page, id])
  useEffect(() => { document.title = `${t(TITRES[page] ?? ['Page introuvable', 'Page not found'])}, RAXOL Côte d'Ivoire` }, [page, t])

  // Accès réservés. Sur le vrai site, le serveur doit aussi refuser ces données.
  const garde = page === 'gestion' ? (!equipe ? 'equipe' : !id || (equipe.role === 'secretariat' && id !== 'secretariat') || (id === 'pdg' && equipe.role !== 'pdg') ? accueilRole(equipe.role) : null)
    : page === 'compte' && !client ? 'connexion' : ['connexion', 'inscription'].includes(page) && client ? (lignes.length ? 'catalogue' : 'compte') : null
  useEffect(() => { if (garde && garde !== `${page}/${id}`) aller(garde, true) }, [garde, page, id])

  const contenu = () => {
    if (garde && garde !== `${page}/${id}`) return null
    const act = ACTIVITES.find((a) => a.slug === id), sol = SOLUTIONS.find((s) => s.slug === id), ser = SERVICES.find((s) => s.slug === id)
    switch (page) {
      case '': return <Accueil cat={cat} />
      case 'activites': return !id ? <P.Activites /> : act ? <P.PageActivite key={id} a={act} cat={cat} /> : <P.Introuvable />
      case 'solutions': return !id ? <P.Solutions /> : sol ? <P.PageSolution key={id} s={sol} cat={cat} /> : <P.Introuvable />
      case 'services': return !id ? <P.Services /> : ser ? <P.PageService key={id} s={ser} /> : <P.Introuvable />
      case 'entreprise': return <P.Entreprise cat={cat} />
      case 'marques': return <P.Marques cat={cat} />
      case 'documentation': return <P.Documentation cat={cat} />
      case 'actualites': return id ? <P.PageArticle slug={id} cat={cat} /> : <P.Actualites />
      case 'faq': return <P.Faq />
      case 'contact': return <P.Contact />
      case 'mentions': return <P.Mentions />
      case 'catalogue': return <Catalogue cat={cat} />
      case 'produit': return <PageProduit key={id} id={Number(id)} cat={cat} />
      case 'connexion': return <Connexion />
      case 'inscription': return <Inscription />
      case 'mot-de-passe': return <Oubli />
      case 'equipe': return <Equipe />
      case 'compte': return <MonCompte cat={cat} />
      case 'gestion': return <Suspense fallback={<p className="chargement">Ouverture de l'espace gestion…</p>}><Gestion cat={cat} /></Suspense>
      default: return <P.Introuvable />
    }
  }
  const claire = ['activites', 'solutions'].includes(page) && !id
  return <>
    {charge && <div className="ouverture" aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && setCharge(false)}><img src="/rendus/logo-noir.png" alt="" /></div>}
    {erreur && <p className="erreur-globale" role="alert">{t(["Le catalogue n'a pas pu être chargé. Rechargez la page.", 'The catalogue could not be loaded. Reload the page.'])}</p>}
    {page === 'gestion' ? contenu() : <div className="site">
      {!seule && <Entete volet={volet} setVolet={setVolet} cat={cat} sombre={!claire} nu={page === 'catalogue' || page === 'produit'} />}
      {contenu()}
      {!seule && <><Pied /><Tiroir /></>}
    </div>}
  </>
}
