import { useState, type FormEvent, type ReactNode } from 'react'
import { ACTIVITES } from '../lib/contenu'
import { EQUIPE, type Role } from '../lib/comptes-demo'
import { connecter, connecterEquipe, deconnecter, emailPris, inscrire, useCompte } from '../lib/compte'
import { changerLangue, useLangue, useT, type T } from '../lib/i18n'
import { ajouter } from '../lib/panier'
import { aller } from '../lib/route'
import { cfa, chercher, total, useEtat, type Commande, type Produit } from '../lib/store'
import { Hero, Logo } from '../ui/Cadre'
import Icone from '../ui/Icones'
import { Etapes } from './Pages'

function Moitie({ children }: { children: ReactNode }) {
  const t = useT(), l = useLangue()
  return <main className="moitie"><a className="moitie-image" href="#/" aria-label={t(["Raxol, retour à l'accueil", 'Raxol, back to home'])}><Logo ton="mono" /></a><div className="moitie-form"><div className="moitie-haut"><a href="#/">{t(['Retour au site', 'Back to site'])}</a><button onClick={() => changerLangue(l === 'fr' ? 'en' : 'fr')} lang={l === 'fr' ? 'en' : 'fr'}>{l === 'fr' ? 'English' : 'Français'}</button></div><div className="moitie-corps">{children}</div></div></main>
}
export function MotDePasse({ label, v, set, neuf }: { label: string; v: string; set: (s: string) => void; neuf?: boolean }) {
  const t = useT()
  const [vu, setVu] = useState(false)
  return <div className="mdp"><label>{label}<input type={vu ? 'text' : 'password'} required minLength={neuf ? 8 : undefined} maxLength={128} value={v} onChange={(e) => set(e.target.value)} autoComplete={neuf ? 'new-password' : 'current-password'} /></label><button type="button" onClick={() => setVu(!vu)} aria-pressed={vu} aria-label={t(['Afficher le mot de passe', 'Show password'])}><Icone n="oeil" /></button></div>
}

export function Connexion() {
  const t = useT()
  const [email, setEmail] = useState(''), [mdp, setMdp] = useState(''), [garder, setGarder] = useState(false)
  const [err, setErr] = useState(false), [attente, setAttente] = useState(false)
  const partir = async (e: FormEvent) => {
    e.preventDefault()
    setAttente(true); setErr(false)
    const ok = await connecter(email, mdp, garder)
    setAttente(false)
    if (!ok) setErr(true) // sinon App redirige vers le compte ou le catalogue
  }
  return <Moitie><h1>{t(['Connectez-vous à votre compte', 'Sign in to your account'])}</h1>
    <form className="form une" onSubmit={partir}>{err && <p className="message ko" role="alert">{t(["E-mail ou mot de passe incorrect. Vérifiez-les, ou créez un compte si c'est votre première visite.", 'Wrong email or password. Check them, or create an account if this is your first visit.'])}</p>}
      <label>E-mail<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><MotDePasse label={t(['Mot de passe', 'Password'])} v={mdp} set={setMdp} />
      <div className="ligne-options"><label className="coche"><input type="checkbox" checked={garder} onChange={(e) => setGarder(e.target.checked)} />{t(['Se souvenir de moi', 'Remember me'])}</label><a href="#/mot-de-passe">{t(['Mot de passe oublié ?', 'Forgot password?'])}</a></div>
      <button className="btn sombre large" disabled={attente}>{attente ? t(['Vérification…', 'Checking…']) : t(['Se connecter', 'Sign in'])}</button></form>
    <p className="pas-compte">{t(['Pas encore de compte ?', 'No account yet?'])} <a href="#/inscription">{t(['Créer un compte', 'Create an account'])}</a></p><p className="acces-equipe"><a href="#/equipe">{t(['Accès équipe', 'Team access'])}</a></p></Moitie>
}

export function Inscription() {
  const t = useT()
  const [n, setN] = useState(1)
  const [d, setD] = useState({ prenom: '', nom: '', email: '', tel: '', profil: 'Particulier', societe: '', ville: '', activite: '' })
  const [m1, setM1] = useState(''), [m2, setM2] = useState(''), [err, setErr] = useState<T | null>(null), [attente, setAttente] = useState(false)
  const c = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) })
  const PRIS: T = ['Un compte existe déjà avec cet e-mail. Connectez-vous.', 'An account already uses this email. Sign in instead.']
  const suite = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (n === 1 && emailPris(d.email)) return setErr(PRIS)
    if (n < 3) return setN(n + 1)
    if (m1 !== m2) return setErr(['Les deux mots de passe sont différents.', 'The two passwords do not match.'])
    setAttente(true)
    const ok = await inscrire(d, m1)
    setAttente(false)
    if (!ok) setErr(PRIS)
  }
  const profils: T[] = [['Particulier', 'Private customer'], ['Garage ou atelier', 'Garage or workshop'], ['Revendeur', 'Reseller'], ['Entreprise', 'Company']]
  const pro = d.profil !== 'Particulier'
  return <Moitie><h1>{t(['Créez votre compte', 'Create your account'])}</h1><Etapes n={n} total={3} />
    <form className="form" onSubmit={suite} key={n}>{err && <p className="message ko l2" role="alert">{t(err)}</p>}
      {n === 1 && <><label>{t(['Prénom', 'First name'])}<input required maxLength={60} autoComplete="given-name" {...c('prenom')} /></label><label>{t(['Nom', 'Last name'])}<input required maxLength={60} autoComplete="family-name" {...c('nom')} /></label><label className="l2">E-mail<input type="email" required autoComplete="email" {...c('email')} /></label><label className="l2">{t(['Téléphone', 'Phone'])}<input type="tel" required pattern="[\+0-9 \(\)\.\-]{8,20}" title={t(['8 chiffres ou plus', '8 digits or more'])} placeholder="+225" autoComplete="tel" {...c('tel')} /></label></>}
      {n === 2 && <><fieldset className="l2"><legend>{t(['Vous êtes', 'You are'])}</legend><div className="choix">{profils.map((x) => <label key={x[0]}><input type="radio" name="profil" checked={d.profil === x[0]} onChange={() => setD({ ...d, profil: x[0] })} /><span>{t(x)}</span></label>)}</div></fieldset>
        {pro && <label className="l2">{t(["Nom de l'entreprise", 'Company name'])}<input required maxLength={80} autoComplete="organization" {...c('societe')} /></label>}<label>{t(['Ville', 'City'])}<input required maxLength={60} autoComplete="address-level2" {...c('ville')} /></label><label>{t(['Activité (facultatif)', 'Activity (optional)'])}<select {...c('activite')}><option value="">{t(['Choisir', 'Choose'])}</option>{ACTIVITES.map((a) => <option key={a.slug} value={a.nom[0]}>{t(a.nom)}</option>)}</select></label></>}
      {n === 3 && <div className="l2 form une"><MotDePasse neuf label={t(['Mot de passe (8 caractères ou plus)', 'Password (8 characters or more)'])} v={m1} set={setM1} /><MotDePasse neuf label={t(['Répétez le mot de passe', 'Repeat the password'])} v={m2} set={setM2} /><p className="note">{t(["Site de démonstration : n'utilisez pas un mot de passe que vous avez déjà ailleurs.", 'Demonstration site: do not reuse a password you already have elsewhere.'])}</p></div>}
      <div className="form-bas l2">{n > 1 && <button type="button" className="btn contour" onClick={() => { setErr(null); setN(n - 1) }}>{t(['Retour', 'Back'])}</button>}<button className="btn sombre" disabled={attente}>{n < 3 ? t(['Continuer', 'Continue']) : attente ? t(['Création…', 'Creating…']) : t(['Créer mon compte', 'Create my account'])}</button></div></form>
    <p className="pas-compte">{t(['Déjà un compte ?', 'Already have an account?'])} <a href="#/connexion">{t(['Se connecter', 'Sign in'])}</a></p></Moitie>
}
export function Oubli() {
  const t = useT()
  const [ok, setOk] = useState(false)
  return <Moitie><h1>{t(['Mot de passe oublié', 'Forgot password'])}</h1>{ok ? <><p className="message ok" role="status">{t(["Dans la version finale, un lien de changement partira à cette adresse si elle correspond à un compte. La démonstration n'envoie aucun e-mail.", 'In the final version, a reset link will go to this address if it matches an account. The demonstration sends no email.'])}</p><p className="pas-compte"><a href="#/connexion">{t(['Revenir à la connexion', 'Back to sign in'])}</a></p></> :
    <form className="form une" onSubmit={(e) => { e.preventDefault(); setOk(true) }}><p>{t(['Entrez votre e-mail pour recevoir un lien de changement.', 'Enter your email to receive a reset link.'])}</p><label>E-mail<input type="email" required autoComplete="email" /></label><button className="btn sombre large">{t(['Recevoir le lien', 'Get the link'])}</button><p className="pas-compte"><a href="#/connexion">{t(['Revenir à la connexion', 'Back to sign in'])}</a></p></form>}</Moitie>
}

export const accueilRole = (r: Role) => (r === 'pdg' ? 'gestion/pdg' : r === 'gestionnaire' ? 'gestion/clients' : 'gestion/secretariat')
export function Equipe() {
  const t = useT()
  const [email, setEmail] = useState(''), [mdp, setMdp] = useState(''), [err, setErr] = useState(false)
  const entrer = (e: string, m: string) => { const r = connecterEquipe(e, m); if (r) aller(accueilRole(r)); else setErr(true) }
  const noms: Record<Role, T> = { secretariat: ['Secrétariat', 'Office'], gestionnaire: ['Gestionnaire', 'Manager'], pdg: ['PDG', 'CEO'] }
  return <main className="equipe"><div className="equipe-carte"><Logo ton="noir" /><h1>{t(['Accès équipe', 'Team access'])}</h1>
    <form className="form une" onSubmit={(e) => { e.preventDefault(); entrer(email, mdp) }}>{err && <p className="message ko" role="alert">{t(["Identifiants d'équipe incorrects.", 'Wrong team credentials.'])}</p>}
      <label>{t(['E-mail professionnel', 'Work email'])}<input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label><MotDePasse label={t(['Mot de passe', 'Password'])} v={mdp} set={setMdp} /><button className="btn sombre large">{t(['Se connecter', 'Sign in'])}</button></form>
    <div className="equipe-demo"><p>{t(['Démonstration : entrer directement comme', 'Demonstration: go straight in as'])}</p><div>{EQUIPE.map((x) => <button key={x.role} onClick={() => entrer(x.email, x.mdp)}>{t(noms[x.role])}</button>)}</div></div>
    <p className="pas-compte"><a href="#/connexion">{t(['Je suis client', 'I am a customer'])}</a></p></div></main>
}

export function MonCompte({ cat }: { cat: Produit[] }) {
  const t = useT(), l = useLangue(), { client } = useCompte(), etat = useEtat()
  if (!client) return null
  const cmds = (etat?.commandes ?? []).filter((c) => c.compte === client.id).reverse()
  const reprendre = (c: Commande) => c.lignes.forEach((x) => { const p = cat.find((y) => y.id === x.id) ?? chercher(cat, x.nom)[0]; if (p) ajouter(p, x.qte) })
  return <main><Hero titre={t([`Bonjour ${client.prenom}`, `Hello ${client.prenom}`])} photo="/photos/moteur.webp" />
    <div className="espace"><section><h2>{t(['Mes commandes', 'My orders'])}</h2>{!cmds.length ? <div className="vide"><p>{t(['Vous n’avez pas encore commandé.', 'You have not ordered yet.'])}</p><a className="btn" href="#/catalogue">{t(['Ouvrir le catalogue', 'Open the catalogue'])}</a></div> : <ul className="commandes">{cmds.map((c) => <li key={c.no}><div className="cmd-tete"><strong>{t([`Commande n° ${c.no}`, `Order no. ${c.no}`])}</strong><span>{new Date(c.date).toLocaleDateString(l === 'fr' ? 'fr-FR' : 'en-GB')}</span><b className={'statut' + (c.traitee ? ' ok' : '')}>{c.traitee ? t(['Traitée', 'Processed']) : t(['En attente', 'Waiting'])}</b></div><p>{c.lignes.map((x) => `${x.qte} × ${x.nom}`).join(', ')}</p><div className="cmd-bas"><strong>{cfa(total(c.lignes))}</strong><button className="btn contour" onClick={() => reprendre(c)}>{t(['Commander à nouveau', 'Order again'])}</button></div></li>)}</ul>}</section>
      <aside><h2>{t(['Mes informations', 'My details'])}</h2><dl><dt>{t(['Nom', 'Name'])}</dt><dd>{client.prenom} {client.nom}</dd>{client.societe && <><dt>{t(['Entreprise', 'Company'])}</dt><dd>{client.societe}</dd></>}<dt>E-mail</dt><dd>{client.email}</dd><dt>{t(['Téléphone', 'Phone'])}</dt><dd>{client.tel}</dd><dt>{t(['Ville', 'City'])}</dt><dd>{client.ville}</dd></dl><button className="btn contour" onClick={() => { deconnecter(); aller('') }}>{t(['Se déconnecter', 'Sign out'])}</button></aside></div></main>
}
