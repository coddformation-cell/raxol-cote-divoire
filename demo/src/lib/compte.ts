import { useSyncExternalStore } from 'react'
import { EQUIPE, type Role } from './comptes-demo'

// Démonstration : comptes gardés dans ce navigateur. Le mot de passe n'est jamais enregistré, seulement son empreinte.
// Un vrai site doit vérifier les comptes et les rôles sur un serveur.
export type Client = { id: string; email: string; prenom: string; nom: string; societe: string; tel: string; ville: string; profil: string; activite: string; cree: number; sel: string; empreinte: string }
export type Session = { sorte: 'client'; id: string } | { sorte: 'equipe'; role: Role; nom: string }
const CC = 'raxol-demo-clients', CS = 'raxol-demo-session'
const abonnes = new Set<() => void>()
const json = <T,>(s: string | null, d: T): T => { try { return s ? JSON.parse(s) : d } catch { return d } }
const lireStock = (s: () => Storage, c: string) => { try { return s().getItem(c) } catch { return null } }
let clients = json<Client[]>(lireStock(() => localStorage, CC), [])
let session = json<Session | null>(lireStock(() => sessionStorage, CS) ?? lireStock(() => localStorage, CS), null)
let vue: { clients: Client[]; session: Session | null } = { clients, session }
const prevenir = () => { vue = { clients, session }; abonnes.forEach((f) => f()) }
addEventListener('storage', (e) => { if (e.key === CC) { clients = json(e.newValue, []); prevenir() } })

const ouvrir = (s: Session, souvenir: boolean) => {
  session = s
  try { sessionStorage.removeItem(CS); localStorage.removeItem(CS); (souvenir ? localStorage : sessionStorage).setItem(CS, JSON.stringify(s)) } catch { /* session en mémoire */ }
  prevenir()
}
export const deconnecter = () => {
  session = null
  try { sessionStorage.removeItem(CS); localStorage.removeItem(CS) } catch { /* rien */ }
  prevenir()
}
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('')
async function hacher(mdp: string, sel: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sel), iterations: 210000 }, k, 256))
}
const norme = (e: string) => e.trim().toLowerCase()
export const emailPris = (e: string) => clients.some((c) => c.email === norme(e))

export async function inscrire(d: Omit<Client, 'id' | 'cree' | 'sel' | 'empreinte'>, mdp: string) {
  if (emailPris(d.email)) return false
  const sel = hex(crypto.getRandomValues(new Uint8Array(16)))
  const c: Client = { ...d, email: norme(d.email), id: crypto.randomUUID(), cree: Date.now(), sel, empreinte: await hacher(mdp, sel) }
  clients = [...clients, c]
  try { localStorage.setItem(CC, JSON.stringify(clients)) } catch { /* en mémoire */ }
  ouvrir({ sorte: 'client', id: c.id }, false)
  return true
}
export async function connecter(email: string, mdp: string, souvenir: boolean) {
  const c = clients.find((x) => x.email === norme(email))
  if (!c || (await hacher(mdp, c.sel)) !== c.empreinte) return false
  ouvrir({ sorte: 'client', id: c.id }, souvenir)
  return true
}
export function connecterEquipe(email: string, mdp: string) {
  const e = EQUIPE.find((x) => x.email === norme(email) && x.mdp === mdp)
  if (!e) return null
  ouvrir({ sorte: 'equipe', role: e.role, nom: e.nom }, false)
  return e.role
}
export const useCompte = () => {
  const v = useSyncExternalStore((f) => (abonnes.add(f), () => abonnes.delete(f)), () => vue)
  const s = v.session
  return { ...v, client: s?.sorte === 'client' ? v.clients.find((c) => c.id === s.id) ?? null : null, equipe: s?.sorte === 'equipe' ? s : null }
}
