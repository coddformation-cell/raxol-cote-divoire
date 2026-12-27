import { useSyncExternalStore } from 'react'
export type Route = { page: string; id: string; params: URLSearchParams; brut: string }
const lire = () => location.hash.replace(/^#\/?/, '')
export const useRoute = (): Route => {
  const brut = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, lire)
  const [chemin, q = ''] = brut.split('?')
  const [page = '', id = ''] = chemin.split('/')
  return { page, id, params: new URLSearchParams(q), brut }
}
export const aller = (chemin: string, remplacer = false) => { if (remplacer) location.replace('#/' + chemin); else location.hash = '#/' + chemin }
export const versCatalogue = (type?: string, q?: string) => {
  const p = new URLSearchParams()
  if (type) p.set('type', type)
  if (q) p.set('q', q)
  return '#/catalogue' + (p.size ? '?' + p : '')
}
