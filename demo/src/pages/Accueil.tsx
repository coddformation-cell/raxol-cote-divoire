import { useEffect, useRef, useState } from 'react'
import { ARTICLES, SERVICES } from '../lib/contenu'
import { useT } from '../lib/i18n'
import type { Produit } from '../lib/store'
import { BlocCatalogue, Recherche } from '../ui/Cadre'
import Icone from '../ui/Icones'
import { reduit } from '../ui/Scene3D'
import SceneHuile from '../ui/SceneHuile'

const PHOTOS = ['chantier', 'moteur', 'route', 'usine']
export default function Accueil({ cat }: { cat: Produit[] }) {
  const t = useT()
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(reduit)
  useEffect(() => {
    if (pause) return
    const x = setInterval(() => setI((v) => (v + 1) % PHOTOS.length), 6000)
    return () => clearInterval(x)
  }, [pause])
  return <main>
    <section className={'accueil-hero' + (pause ? ' pause' : '')}>
      <div className="fondu" aria-hidden="true">{PHOTOS.map((p, n) => <img key={p} src={`/photos/${p}.webp`} alt="" className={n === i ? 'vu' : ''} loading={n ? 'lazy' : 'eager'} />)}</div>
      <h1>{t(['Votre', 'Your'])} <em>{t(['partenaire', 'partner'])}</em> {t(['en', 'in'])}<br />{t(['huiles & filtres', 'oils & filters'])}</h1>
      <button className="pause-btn" onClick={() => setPause(!pause)} aria-label={pause ? t(['Relancer les photos', 'Play the photos']) : t(['Mettre les photos en pause', 'Pause the photos'])}><Icone n={pause ? 'lecture' : 'pause'} t={16} /></button>
    </section>
    <section className="barre-rech"><div><h2>{t(['Recherche', 'Search'])}</h2><p>{t(['Vous cherchez un filtre, une huile, une marque ?', 'Looking for a filter, an oil, a brand?'])}</p><Recherche cat={cat} /></div><BlocCatalogue court /></section>
    <section className="deux-mondes">
      <a href="#/activites"><img src="/rendus/activites-ensemble.webp" alt="" width="1400" height="960" /><h2>{t(['Nos activités', 'Our activities'])}</h2></a>
      <a href="#/solutions"><img src="/rendus/solutions-ensemble.webp" alt="" width="1400" height="960" /><h2>{t(['Nos solutions', 'Our solutions'])}</h2></a>
    </section>
    <SceneHuile />
    <Glissiere />
    <section className="actus"><h2>{t(['Actualités', 'News'])}</h2>
      <div>{ARTICLES.slice(0, 2).map((a) => <article key={a.slug}><img src={a.photo} alt="" loading="lazy" /><div><span className="tag">{t(a.tag)}</span><h3><a href={'#/actualites/' + a.slug}>{t(a.titre)}</a></h3><p>{t(a.chapeau)}</p></div></article>)}
        <p className="tout"><a href="#/actualites">{t(['Toutes les actualités', 'All news'])}</a></p></div></section>
  </main>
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

