import { useSyncExternalStore } from 'react'
import type { Ligne, Produit } from './store'
const CLE = 'raxol-demo-panier'
let etat: { lignes: Ligne[]; ouvert: boolean } = { lignes: [], ouvert: false }
try { etat.lignes = JSON.parse(localStorage.getItem(CLE) || '[]') } catch { /* panier vide */ }
const abonnes = new Set<() => void>()
const maj = (e: Partial<typeof etat>) => {
  etat = { ...etat, ...e }
  try { localStorage.setItem(CLE, JSON.stringify(etat.lignes)) } catch { /* en mémoire */ }
  abonnes.forEach((f) => f())
}
export const usePanier = () => useSyncExternalStore((f) => (abonnes.add(f), () => abonnes.delete(f)), () => etat)
export const ouvrirPanier = (ouvert: boolean) => maj({ ouvert })
export const viderPanier = () => maj({ lignes: [] })
export const changerQte = (id: number, d: number) => maj({ lignes: etat.lignes.flatMap((l) => (l.id !== id ? [l] : l.qte + d > 0 ? [{ ...l, qte: Math.min(999, l.qte + d) }] : [])) })
export function ajouter(p: Produit, qte = 1) {
  const la = etat.lignes.some((l) => l.id === p.id)
  maj({ ouvert: true, lignes: la ? etat.lignes.map((l) => (l.id === p.id ? { ...l, qte: l.qte + qte } : l)) : [...etat.lignes, { id: p.id, nom: p.nom, type: p.type, prix: p.prix, qte }] })
}
