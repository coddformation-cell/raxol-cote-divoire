import { useEffect, useRef, useState } from 'react'
import type { Maquette } from '../three/maquette'
export const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Maquette vivante, chargée seulement quand elle approche de l'écran. Une image prend le relais sans WebGL. */
export default function Scene3D({ jeu, fixe, sel = -1, choisir, label }: { jeu: 'activites' | 'solutions'; fixe?: number; sel?: number; choisir?: (i: number) => void; label: string }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const m = useRef<Maquette | null>(null)
  const clic = useRef(choisir)
  const [ko, setKo] = useState(false)
  const image = `/rendus/${jeu}-${fixe ?? 'ensemble'}.webp`
  const interactif = !!choisir
  useEffect(() => { clic.current = choisir })
  useEffect(() => {
    let mort = false, lance = false, vu = false
    const io = new IntersectionObserver(([e]) => {
      vu = e.isIntersecting
      m.current?.actif(vu)
      if (vu && !lance) {
        lance = true
        import('../three/maquette').then((x) => {
          if (mort) return
          m.current = x.creerMaquette(toile.current!, { jeu, fixe, reduit: reduit(), choisir: interactif ? (i) => clic.current?.(i) : undefined })
          m.current.actif(vu)
        }).catch(() => setKo(true))
      }
    }, { rootMargin: '300px' })
    io.observe(toile.current!)
    return () => { mort = true; io.disconnect(); m.current?.detruire(); m.current = null }
  }, [jeu, fixe, interactif])
  useEffect(() => { if (fixe === undefined) m.current?.choisir(sel) }, [sel, fixe])
  return <div className="scene3d"><canvas ref={toile} role="img" aria-label={label} hidden={ko} />{ko && <img src={image} alt={label} />}</div>
}
