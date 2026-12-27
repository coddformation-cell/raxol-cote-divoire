import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useT, type T } from '../lib/i18n'
import type { Scene } from '../three/stage'
import { reduit } from './Scene3D'
gsap.registerPlugin(ScrollTrigger)

const PIECES: [T, T][] = [
  [['Boîtier', 'Housing'], ["Résiste à la pression de l'huile.", 'Withstands the oil pressure.']],
  [['Ressort', 'Spring'], ["Garde l'élément bien en place.", 'Keeps the element firmly in place.']],
  [['Papier plissé', 'Pleated paper'], ['Retient les saletés. Les plis agrandissent la surface.', 'Traps dirt. The pleats add surface area.']],
  [['Tube central', 'Centre tube'], ["Laisse ressortir l'huile propre.", 'Lets the clean oil back out.']],
  [['Embase et joint', 'Base and seal'], ['Vissent le filtre au moteur, sans fuite.', 'Fix the filter to the engine without leaks.']],
]
/** Le défilement pilote le bidon, l'huile puis le filtre démonté. */
export default function SceneHuile() {
  const t = useT()
  const scene3d = useRef<HTMLElement>(null), toile = useRef<HTMLCanvasElement>(null)
  const etiquettes = useRef<(HTMLLIElement | null)[]>([])
  const [sans3d, setSans3d] = useState(false)
  useEffect(() => {
    const s = scene3d.current!, r = reduit()
    let sc: Scene | null = null, mort = false, visible = true, prog = 0
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: s, start: 'top top', end: 'bottom bottom', scrub: r ? true : 0.4,
        onUpdate: (st) => {
          prog = r ? [0, 0.36, 0.9].reduce((a, b) => (Math.abs(b - st.progress) < Math.abs(a - st.progress) ? b : a)) : st.progress
          sc?.progres(prog)
        },
      } })
      tl.set({}, {}, 1)
        .to('.concept', { autoAlpha: 0, y: -90, duration: 0.07 }, 0.12)
        .fromTo('.inondation', { yPercent: 106 }, { yPercent: 0, duration: 0.17 }, 0.29)
        .fromTo('.texte-huile', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.28)
        .to('.texte-huile', { autoAlpha: 0, y: -50, duration: 0.05 }, 0.46)
        .fromTo('.texte-filtre', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.58)
      if (!r) gsap.fromTo('.mots', { xPercent: 0 }, { xPercent: -46, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: '45% top', scrub: 0.4 } })
    }, s)
    import('../three/stage').then((m) => m.creerScene(toile.current!, etiquettes.current as HTMLElement[], r)).then((x) => {
      if (mort) return x.detruire()
      sc = x
      x.progres(prog)
      x.actif(visible)
      s.classList.add('prete')
    }).catch(() => setSans3d(true))
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sc?.actif(visible) })
    io.observe(s)
    let bas: number | null = null
    const down = (e: PointerEvent) => { if (!(e.target as Element).closest('a,button')) bas = e.clientX }
    const move = (e: PointerEvent) => {
      sc?.regard((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
      if (bas !== null) { sc?.pousser(e.clientX - bas); bas = e.clientX }
    }
    const up = () => (bas = null)
    s.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      mort = true
      sc?.detruire()
      ctx.revert()
      io.disconnect()
      s.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [])
  return <section className={'scene' + (sans3d ? ' sans-3d' : '')} ref={scene3d}>
    <div className="scene-fixe">
      <p className="mots" aria-hidden="true">{t(['Lubrifier Filtrer Protéger', 'Lubricate Filter Protect'])}</p>
      <div className="inondation" aria-hidden="true"><svg viewBox="0 0 2400 90" preserveAspectRatio="none"><path d="M0 50 Q150 0 300 50 T600 50 T900 50 T1200 50 T1500 50 T1800 50 T2100 50 T2400 50 V90 H0Z" /></svg></div>
      <canvas ref={toile} aria-hidden="true" />
      {sans3d && <img className="secours" src="/rendus/bidon.webp" alt="" />}
      <div className="concept"><h2>{t(['Le concept Raxol', 'The Raxol concept'])}</h2><p>{t(["Une bonne huile et un bon filtre vont ensemble. Nous réunissons les deux, pour la voiture du quotidien comme pour l'engin de chantier.", 'Good oil and a good filter go together. We bring you both, for the family car as well as the site excavator.'])}</p><a className="btn" href="#/entreprise">{t(['Découvrir', 'Discover'])}</a></div>
      <div className="texte-huile"><h2>{t(["Une bonne huile coûte moins cher qu'un moteur", 'Good oil costs less than an engine'])}</h2><p>{t(['Elle refroidit, nettoie et empêche le métal de frotter contre le métal.', 'It cools, cleans and stops metal rubbing on metal.'])}</p></div>
      <div className="texte-filtre"><h2>{t(["Ce qu'il y a dans un filtre", 'What is inside a filter'])}</h2></div>
      <ol className="etiquettes">{PIECES.map(([n, d], i) => <li key={i} ref={(e) => { etiquettes.current[i] = e }}><div><strong>{t(n)}</strong><span>{t(d)}</span></div></li>)}</ol>
    </div>
  </section>
}
