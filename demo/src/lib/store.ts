import { useSyncExternalStore } from 'react'

export type Produit = { id: number; nom: string; prix: number; image: string; type: string; marque: string }
export type Ligne = { id: number; nom: string; type: string; prix: number; qte: number }
export const MODES = ['Espèces', 'Mobile money', 'Virement', 'Chèque', 'À crédit'] as const
export type Mode = (typeof MODES)[number]
export type Vente = { no: number; date: number; client: string; par: string; mode: Mode; lignes: Ligne[] }
export type Commande = { no: number; date: number; client: string; tel: string; lignes: Ligne[]; compte?: string; traitee?: boolean }
export type Message = { no: number; date: number; nom: string; email: string; tel: string; sujet: string; texte: string }
type Etat = { v: 1; messages?: Message[]; ventes: Vente[]; commandes: Commande[]; stock: Record<number, number>; no: number }

export const cfa = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0') + '\u00a0CFA'
export const total = (l: Ligne[]) => l.reduce((s, x) => s + x.prix * x.qte, 0)
export const SEUIL = 3
export const JOUR = 86400000
export const debutJour = (d: number) => new Date(d).setHours(0, 0, 0, 0)

// Catalogue réel, chargé une seule fois
let promesse: Promise<Produit[]> | null = null
export const chargerCatalogue = () =>
  (promesse ??= fetch('/catalogue.json').then((r) => {
    if (!r.ok) throw new Error('catalogue')
    return r.json()
  }))

const cle = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '')
/** « lf 3460 » trouve LF3460 : on compare aussi sans les espaces. */
export function chercher(liste: Produit[], q: string) {
  const mots = cle(q).split(' ').filter(Boolean)
  if (!mots.length) return liste
  const colle = mots.join('')
  const note = (p: Produit) => {
    const t = cle(p.nom + ' ' + p.type + ' ' + p.marque)
    const c = t.replace(/ /g, '')
    if (cle(p.nom).replace(/ /g, '').startsWith(colle)) return 3
    if (c.includes(colle)) return 2
    return mots.every((m) => c.includes(m)) ? 1 : 0
  }
  return liste.map((p) => [note(p), p] as const).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, p]) => p)
}

// Stock de départ fictif, stable pour chaque produit
const depart = (id: number) => {
  const h = (id * 2654435761) >>> 0
  return h % 41 === 0 ? 0 : h % 19 === 0 ? 1 + (h % 3) : 5 + (h % 27)
}
export const stockDe = (e: Etat, id: number) => e.stock[id] ?? depart(id)

const CLE = 'raxol-demo-v1'
let etat: Etat | null = null
const abonnes = new Set<() => void>()
const publier = (e: Etat) => {
  etat = e
  try { localStorage.setItem(CLE, JSON.stringify(e)) } catch { /* navigation privée : la démo reste en mémoire */ }
  abonnes.forEach((f) => f())
}
// Une vente saisie dans un onglet met à jour l'espace PDG ouvert dans un autre
addEventListener('storage', (e) => {
  if (e.key === CLE && e.newValue) {
    etat = JSON.parse(e.newValue)
    abonnes.forEach((f) => f())
  }
})
export const useEtat = () => useSyncExternalStore((f) => (abonnes.add(f), () => abonnes.delete(f)), () => etat)

export function initialiser(cat: Produit[], force = false) {
  if (etat && !force) return
  if (!force) {
    try {
      const lu = JSON.parse(localStorage.getItem(CLE) || 'null')
      if (lu?.v === 1) { etat = lu; abonnes.forEach((f) => f()); return }
    } catch { /* données illisibles : on repart de zéro */ }
  }
  let g = 20270104
  const r = () => ((g = (g * 1664525 + 1013904223) >>> 0) / 4294967296)
  const pris = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)]
  const dispo = cat.filter((p) => p.prix < 90000)
  const vedettes = [...dispo.filter((p) => p.marque === 'RAXOL').slice(0, 12), ...dispo.filter((_, i) => i % 29 === 0)]
  const clients = ['Client comptoir', 'Client comptoir', 'Garage A (exemple)', 'Garage B (exemple)', 'Transporteur C (exemple)', 'Chantier D (exemple)', 'Ferme E (exemple)']
  const ventes: Vente[] = []
  let no = 1001
  const auj = debutJour(Date.now())
  for (let j = 179; j >= 0; j--) {
    const jour = debutJour(auj - j * JOUR + JOUR / 2)
    if (new Date(jour).getDay() === 0) continue
    const n = 2 + Math.floor(r() * 5 + (180 - j) / 70)
    for (let i = 0; i < n; i++) {
      const date = Math.min(jour + (8 + (i + r()) * (9 / n)) * 3600000, Date.now() - (n - i) * 60000)
      const lignes = Array.from({ length: 1 + Math.floor(r() * 2.4) }, () => {
        const p = pris(vedettes)
        return { id: p.id, nom: p.nom, type: p.type, prix: p.prix, qte: 1 + Math.floor(r() * 3) }
      })
      ventes.push({ no: no++, date, client: pris(clients), par: pris(['Secrétaire 1', 'Secrétaire 2']), mode: pris([...MODES, 'Espèces', 'Mobile money', 'Mobile money']), lignes })
    }
  }
  publier({ v: 1, ventes, commandes: [], stock: {}, no })
}

export function enregistrerVente(v: Omit<Vente, 'no' | 'date'>, commande?: number): string | null {
  if (!etat) return 'Les données ne sont pas encore chargées.'
  const stock = { ...etat.stock }
  for (const l of v.lignes) {
    const reste = stockDe({ ...etat, stock }, l.id) - l.qte
    if (reste < 0) return `Stock insuffisant pour ${l.nom} : il en reste ${stockDe(etat, l.id)}.`
    stock[l.id] = reste
  }
  publier({ ...etat, stock, no: etat.no + 1, ventes: [...etat.ventes, { ...v, no: etat.no, date: Date.now() }], commandes: etat.commandes.map((c) => (c.no === commande ? { ...c, traitee: true } : c)) })
  return null
}
export function envoyerCommande(c: Omit<Commande, 'no' | 'date'>) {
  if (!etat) return 0
  const no = etat.no
  publier({ ...etat, no: etat.no + 1, commandes: [...etat.commandes, { ...c, no, date: Date.now() }] })
  return no
}
export function envoyerMessage(m: Omit<Message, 'no' | 'date'>) {
  if (etat) publier({ ...etat, no: etat.no + 1, messages: [...(etat.messages ?? []), { ...m, no: etat.no, date: Date.now() }] })
}
export function classerMessage(no: number) {
  if (etat) publier({ ...etat, messages: (etat.messages ?? []).filter((m) => m.no !== no) })
}
export function receptionner(id: number, qte: number) {
  if (etat) publier({ ...etat, stock: { ...etat.stock, [id]: stockDe(etat, id) + qte } })
}
