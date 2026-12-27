import { useEffect, useRef, useState, type FormEvent } from 'react'
import { TYPES } from '../lib/contenu'
import { useT } from '../lib/i18n'
import { useCompte } from '../lib/compte'
import { ajouter, changerQte, ouvrirPanier, usePanier, viderPanier } from '../lib/panier'
import { cfa, envoyerCommande, stockDe, total, useEtat, SEUIL, type Produit } from '../lib/store'
import Icone from './Icones'

export function Photo({ p }: { p: Produit }) {
  const t = useT()
  const [ko, setKo] = useState(false)
  if (!p.image || ko) return <span className="sans-photo">{t(['Photo à venir', 'Photo coming soon'])}</span>
  return <img src={p.image} alt="" loading="lazy" onError={() => setKo(true)} />
}
export function Dispo({ id }: { id: number }) {
  const t = useT(), etat = useEtat(), { client, equipe } = useCompte()
  if (!etat) return null
  if (!client && !equipe) return <a className="dispo cachee" href="#/connexion">{t(['Connectez-vous pour voir le stock', 'Sign in to see stock'])}</a>
  const s = stockDe(etat, id)
  return <span className={'dispo' + (s === 0 ? ' zero' : s <= SEUIL ? ' bas' : '')}>{s === 0 ? t(['Épuisé', 'Out of stock']) : s <= SEUIL ? t([`Plus que ${s} en stock`, `Only ${s} left`]) : t([`${s} en stock`, `${s} in stock`])}</span>
}
export function Carte({ p }: { p: Produit }) {
  const t = useT()
  return <article className="carte"><a className="carte-photo" href={'#/produit/' + p.id} tabIndex={-1} aria-hidden="true"><Photo p={p} /></a>
    <p className="carte-type">{t(TYPES[p.type])}{p.marque && ', ' + p.marque}</p><h3><a href={'#/produit/' + p.id}>{p.nom}</a></h3><Dispo id={p.id} />
    <div className="carte-bas"><strong>{cfa(p.prix)}</strong><button className="carre" onClick={() => ajouter(p)} aria-label={t([`Ajouter ${p.nom} à la commande`, `Add ${p.nom} to the order`])}><Icone n="panier" t={20} /></button></div></article>
}

export function Tiroir() {
  const t = useT(), { lignes, ouvert } = usePanier(), { client } = useCompte(), etat = useEtat()
  const r = useRef<HTMLDialogElement>(null)
  const [ok, setOk] = useState(0)
  useEffect(() => {
    const d = r.current!
    if (ouvert && !d.open) d.showModal()
    if (!ouvert && d.open) d.close()
  }, [ouvert])
  const envoyer = (e: FormEvent) => {
    e.preventDefault()
    if (!client) return
    const no = envoyerCommande({ client: client.societe || `${client.prenom} ${client.nom}`, tel: client.tel, lignes, compte: client.id })
    if (no) { setOk(no); viderPanier() }
  }
  const fermer = () => { ouvrirPanier(false); setOk(0) }
  const manque = etat ? lignes.filter((l) => l.qte > stockDe(etat, l.id)) : []
  return <dialog ref={r} className="tiroir" aria-label={t(['Ma commande', 'My order'])} onClose={fermer} onClick={(e) => e.target === e.currentTarget && fermer()} data-lenis-prevent><div>
    <div className="tiroir-tete"><h2>{t(['Ma commande', 'My order'])}</h2><button className="carre clair" onClick={fermer} aria-label={t(['Fermer', 'Close'])}><Icone n="fermer" /></button></div>
    {ok ? <div className="vide" role="status"><p><strong>{t([`Commande n° ${ok} envoyée.`, `Order no. ${ok} sent.`])}</strong></p><p>{t(["L'équipe vous rappelle pour la confirmer. Aucun paiement n'a été pris.", 'The team will call you to confirm. No payment has been taken.'])}</p><a className="btn" href="#/compte" onClick={fermer}>{t(['Suivre ma commande', 'Track my order'])}</a></div>
      : !lignes.length ? <div className="vide"><p>{t(['Votre commande est vide. Ajoutez un produit depuis le catalogue.', 'Your order is empty. Add a product from the catalogue.'])}</p><a className="btn" href="#/catalogue" onClick={fermer}>{t(['Ouvrir le catalogue', 'Open the catalogue'])}</a></div>
        : <form onSubmit={envoyer}><ul className="lignes">{lignes.map((l) => <li key={l.id}><div><strong>{l.nom}</strong><span>{cfa(l.prix)}</span></div>
          <div className="qte"><button type="button" onClick={() => changerQte(l.id, -1)} aria-label={t(['Retirer un ' + l.nom, 'Remove one ' + l.nom])}>−</button><span>{l.qte}</span><button type="button" onClick={() => changerQte(l.id, 1)} aria-label={t(['Ajouter un ' + l.nom, 'Add one ' + l.nom])}>+</button></div></li>)}</ul>
          {client && manque.length > 0 && <p className="message ko">{t([`Stock insuffisant pour ${manque.map((l) => l.nom).join(', ')}. Vous pouvez commander, l'équipe vous donnera une date.`, `Not enough stock for ${manque.map((l) => l.nom).join(', ')}. You can still order and the team will give you a date.`])}</p>}
          <p className="total"><span>Total</span><strong>{cfa(total(lignes))}</strong></p>
          {client ? <button className="btn large">{t(['Envoyer la commande', 'Send the order'])}</button> : <><p className="note">{t(['Un compte gratuit est nécessaire pour commander. Votre commande reste enregistrée ici.', 'You need a free account to order. Your order stays saved here.'])}</p><a className="btn large" href="#/connexion" onClick={fermer}>{t(['Se connecter', 'Sign in'])}</a><a className="btn contour large" href="#/inscription" onClick={fermer}>{t(['Créer un compte', 'Create an account'])}</a></>}
        </form>}
  </div></dialog>
}
