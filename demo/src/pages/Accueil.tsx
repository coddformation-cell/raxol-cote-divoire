import { useEffect, useRef, useState } from 'react'
import { ARTICLES, SERVICES } from '../lib/contenu'
import { useT } from '../lib/i18n'
import type { Produit } from '../lib/store'
import { BlocCatalogue, Recherche } from '../ui/Cadre'
import Icone from '../ui/Icones'
import { reduit } from '../ui/Scene3D'
import SceneHuile from '../ui/SceneHuile'

/** Film d'ouverture. Une version large, une version verticale pour téléphone. */
function useFilm() {
  const m = '(max-aspect-ratio: 4/5)'
  const [haut, setHaut] = useState(() => matchMedia(m).matches)
  useEffect(() => {
    const q = matchMedia(m), f = () => setHaut(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  return haut ? 'film-haut' : 'film-large'
}
const economie = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
export default function Accueil({ cat }: { cat: Produit[] }) {
  const t = useT()
  const film = useFilm()
  const video = useRef<HTMLVideoElement>(null)
  const [pause] = useState(() => reduit() || economie())
  useEffect(() => {
    const v = video.current
    if (!v) return
    v.muted = true
    // Lecture refusée par le navigateur : l'image fixe reste, le bouton permet de lancer.
    if (pause) v.pause()
    else v.play().catch(() => {})
  }, [pause, film])
  return <main>
    <section className="accueil-hero">
      <div className="film" aria-hidden="true"><video key={film} ref={video} src={`film/${film}.mp4`} poster={`film/${film}.webp`} muted loop playsInline preload={pause ? 'none' : 'auto'} disablePictureInPicture tabIndex={-1} /></div>
      <h1>{t(['Votre', 'Your'])}<br /><em>{t(['partenaire', 'partner'])}</em> {t(['en', 'in'])}<br />{t(['huiles & filtres', 'oils & filters'])}</h1>
    </section>
    <section className="barre-rech"><div><h2>{t(['Recherche', 'Search'])}</h2><p>{t(['Vous cherchez un filtre, une huile, une marque ?', 'Looking for a filter, an oil, a brand?'])}</p><Recherche cat={cat} /></div><BlocCatalogue court /></section>
    <section className="deux-mondes">
      <a href="#/activites"><img src="rendus/activites-ensemble.webp" alt="" width="1400" height="960" /><h2>{t(['Nos activités', 'Our activities'])}</h2></a>
      <a href="#/solutions"><img src="rendus/solutions-ensemble.webp" alt="" width="1400" height="960" /><h2>{t(['Nos solutions', 'Our solutions'])}</h2></a>
    </section>
    <Usine />
    <SceneHuile />
    <Glissiere />
    <section className="actus"><h2>{t(['Actualités', 'News'])}</h2>
      <div>{ARTICLES.slice(0, 2).map((a) => <article key={a.slug}><img src={a.photo} alt="" loading="lazy" /><div><span className="tag">{t(a.tag)}</span><h3><a href={'#/actualites/' + a.slug}>{t(a.titre)}</a></h3><p>{t(a.chapeau)}</p></div></article>)}
        <p className="tout"><a href="#/actualites">{t(['Toutes les actualités', 'All news'])}</a></p></div></section>
  </main>
}

/** Film officiel de la marque, le même que sur raxol-cotedivoire.com. YouTube n'est contacté pour la lecture qu'au clic. */
const VIDEO = 'sPQ0eR0VtAE'
function Usine() {
  const t = useT()
  const [lu, setLu] = useState(false)
  const nom = t(["Dans l'usine RAXOL", 'Inside the RAXOL plant'])
  return <section className="usine">
    <div className="usine-texte"><h2>{nom}</h2><p>{t(['Le remplissage, le bouchage, la mise en carton et le stockage des huiles RAXOL, filmés sur place par la marque.', 'Filling, capping, boxing and storing RAXOL oils, filmed on site by the brand.'])}</p></div>
    <div className="usine-video">{lu
      ? <iframe src={`https://www.youtube-nocookie.com/embed/${VIDEO}?autoplay=1&rel=0&playsinline=1`} title={nom} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      : <button onClick={() => setLu(true)}><img src={`https://i.ytimg.com/vi/${VIDEO}/maxresdefault.jpg`} alt="" loading="lazy" /><span><Icone n="lecture" t={30} />{t(['Voir le film', 'Watch the film'])}</span></button>}</div>
  </section>
}

function Glissiere() {
  const t = useT()
  const [i, setI] = useState(0)
  const s = SERVICES[i]
  const r = useRef<HTMLDivElement>(null)
  return <section className="glissiere" aria-label={t(['Nos services', 'Our services'])}>
    <ul className="gl-icones">{SERVICES.map((x, n) => <li key={x.slug}><button aria-pressed={n === i} onClick={() => setI(n)}><span><Icone n={x.icone} t={30} /></span>{t(x.nom)}</button></li>)}</ul>
    <div className="gl-corps" ref={r}><div className="gl-texte" key={s.slug} aria-live="polite"><h2>{t(s.nom)}</h2><p>{t(s.texte)}</p><a className="btn" href={'#/services/' + s.slug}>{t(['Découvrir', 'Discover'])}</a></div>
      <div className="gl-photo">{SERVICES.map((x, n) => <img key={x.slug} src={x.photo} alt="" loading="lazy" className={n === i ? 'vu' : ''} />)}
        <div className="gl-fleches"><button onClick={() => setI((i + SERVICES.length - 1) % SERVICES.length)} aria-label={t(['Service précédent', 'Previous service'])}><Icone n="gauche" /></button><button onClick={() => setI((i + 1) % SERVICES.length)} aria-label={t(['Service suivant', 'Next service'])}><Icone n="droite" /></button></div></div></div>
  </section>
}

