import { useSyncExternalStore } from 'react'
/** Chaque texte est un couple [français, anglais]. */
export type T = readonly [string, string]
export type Langue = 'fr' | 'en'
const CLE = 'raxol-demo-langue'
const abonnes = new Set<() => void>()
let langue: Langue = 'fr'
try { if (localStorage.getItem(CLE) === 'en') langue = 'en' } catch { /* stockage bloqué */ }
document.documentElement.lang = langue
export const changerLangue = (l: Langue) => {
  langue = l
  document.documentElement.lang = l
  try { localStorage.setItem(CLE, l) } catch { /* stockage bloqué */ }
  abonnes.forEach((f) => f())
}
export const useLangue = () => useSyncExternalStore((f) => (abonnes.add(f), () => abonnes.delete(f)), () => langue)
export const useT = () => {
  const l = useLangue()
  return (t: T) => t[l === 'fr' ? 0 : 1]
}
