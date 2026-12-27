import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { TYPES, selection } from '../lib/contenu'
import { useT, type T } from '../lib/i18n'
import { useCompte } from '../lib/compte'
import { ajouter } from '../lib/panier'
import { aller, useRoute, versCatalogue } from '../lib/route'
import { cfa, chercher, type Produit } from '../lib/store'
import { Logo } from '../ui/Cadre'
import { Carte, Dispo, Photo } from '../ui/Produits'
import { ouvrirPanier, usePanier } from '../lib/panier'
import Icone from '../ui/Icones'

/** Bandeau de l'e-catalogue : logo, compte, famille et recherche. */
function Bandeau({ q = '', type = '', children }: { q?: string; type?: string; children?: React.ReactNode }) {
  const t = useT(), { client, equipe } = useCompte(), { lignes } = usePanier()
  const [v, setV] = useState(q)
  const [recu, setRecu] = useState(q)
  if (q !== recu) { setRecu(q); setV(q) }
  const partir = (x: string, k: string, r = false) => aller(versCatalogue(k, x.trim()).slice(2), r)
  // Les résultats suivent la frappe, sans remplir l'historique du navigateur
  useEffect(() => {
    if (v.trim() === q) return
    const x = setTimeout(() => partir(v, type, true), 250)
    return () => clearTimeout(x)
  }, [v, q, type])
  const n = lignes.reduce((s, l) => s + l.qte, 0)
  return <div className="cat-bandeau"><div className="cat-haut"><a href="#/" className="tete-logo" aria-label={t(["Retour à l'accueil", 'Back to home'])}><Logo ton="mono" /></a><a href="#/catalogue" className="cat-nom">E-catalogue</a>
    <a className="cat-compte" href={client ? '#/compte' : equipe ? '#/gestion' : '#/connexion'}><Icone n="compte" t={18} /><span>{client ? client.prenom : equipe ? equipe.nom : t(['Connexion', 'Sign in'])}</span></a>
    <button className="cat-compte" onClick={() => ouvrirPanier(true)} aria-label={t([`Ma commande, ${n} article(s)`, `My order, ${n} item(s)`])}><Icone n="panier" t={18} />{n > 0 && <b>{n}</b>}</button></div>
    <form className="cat-rech" role="search" onSubmit={(e) => { e.preventDefault(); partir(v, type) }}>
      <select value={type} onChange={(e) => partir(v, e.target.value)} aria-label={t(['Famille de produits', 'Product family'])}><option value="">{t(['Tout chercher', 'Search all'])}</option>{Object.entries(TYPES).map(([k, x]) => <option key={k} value={k}>{t(x)}</option>)}</select>
      <input type="search" value={v} onChange={(e) => setV(e.target.value)} placeholder={t(['Référence, nom, marque…', 'Reference, name, brand…'])} aria-label={t(['Référence, nom ou marque', 'Reference, name or brand'])} autoComplete="off" /><button aria-label={t(['Rechercher', 'Search'])}><Icone n="loupe" /></button></form>{children}</div>
}

export default function Catalogue({ cat }: { cat: Produit[] }) {
  const t = useT(), { params } = useRoute(), { client } = useCompte()
  const q = params.get('q') ?? '', type = params.get('type') ?? ''
  const [nb, setNb] = useState({ cle: '', n: 24 })
  const cle = q + '|' + type
  const max = nb.cle === cle ? nb.n : 24
  const qd = useDeferredValue(q)
  const tous = useMemo(() => chercher(cat, qd), [cat, qd])
  const res = useMemo(() => (type ? tous.filter((p) => p.type === type) : tous), [tous, type])
  const accueil = !q && !type
  const raisons: [string, T, T][] = [['boite', ['Gamme complète', 'Complete range'], ['Huiles, filtres et liquides au même endroit.', 'Oils, filters and fluids in one place.']], ['stock', ['Stock visible', 'Visible stock'], ['La quantité restante, une fois connecté.', 'The quantity left, once signed in.']], ['casque', ['Une équipe à Abidjan', 'A team in Abidjan'], ['Un conseil avant de commander.', 'Advice before you order.']], ['bouclier', ['Distributeur agréé', 'Authorised distributor'], ['De RAXOL International.', 'Of RAXOL International.']]]
  return <main className="catalogue">
    <Bandeau q={q} type={type}>{!accueil && <div className="cat-onglets"><a href={versCatalogue('', q)} aria-current={!type ? 'true' : undefined}>{t(['Tout', 'All'])} <span>{tous.length}</span></a>{Object.entries(TYPES).map(([k, x]) => { const n = tous.filter((p) => p.type === k).length; return n || k === type ? <a key={k} href={versCatalogue(k, q)} aria-current={type === k ? 'true' : undefined}>{t(x)} <span>{n}</span></a> : null })}</div>}</Bandeau>
    {accueil ? <div className="cat-corps">
      <section className="cat-une"><div className="cat-offre"><div><h1>{t(["L'huile et le filtre ensemble", 'Oil and filter together'])}</h1><p>{t(['Préparez votre prochaine vidange en une seule commande.', 'Get everything for your next oil change in a single order.'])}</p><a className="btn" href={versCatalogue('Huiles')}>{t(['Voir les huiles', 'See the oils'])}</a></div><img src="/rendus/bidon.webp" alt="" /><img src="/rendus/filtre.webp" alt="" /></div>
        <div className="cat-client"><h2>{client ? t([`Bonjour ${client.prenom}`, `Hello ${client.prenom}`]) : t(['Devenir client', 'Become a customer'])}</h2><p>{client ? t(['Retrouvez vos commandes et recommandez en un clic.', 'Find your orders and reorder in one click.']) : t(['Un compte gratuit pour voir le stock, commander et suivre vos demandes.', 'A free account to see stock, order and track your requests.'])}</p><a className="btn blanc" href={client ? '#/compte' : '#/inscription'}>{client ? t(['Mon espace client', 'My customer area']) : t(['Créer un compte', 'Create an account'])}</a></div></section>
      <section><h2>{t(['Familles de produits', 'Product families'])}</h2><ul className="familles">{Object.entries(TYPES).filter(([k]) => k !== 'Autres références').map(([k, x]) => { const p = selection(cat, (y) => y.type === k, 1)[0]; return <li key={k}><a href={versCatalogue(k)}><div>{p && <Photo p={p} />}</div><strong>{t(x)}</strong><span>{t([`${cat.filter((y) => y.type === k).length} références`, `${cat.filter((y) => y.type === k).length} references`])}</span></a></li> })}</ul></section>
      <section className="cat-grands"><a href="#/activites"><div><h2>{t(['Par métier', 'By trade'])}</h2><p>{t(['Chantier, mine, port, transport…', 'Construction, mining, port, transport…'])}</p></div><img src="/rendus/activites-ensemble.webp" alt="" loading="lazy" /></a><a href="#/solutions"><div><h2>{t(['Par circuit', 'By circuit'])}</h2><p>{t(['Moteur, hydraulique, carburant…', 'Engine, hydraulics, fuel…'])}</p></div><img src="/rendus/solutions-ensemble.webp" alt="" loading="lazy" /></a></section>
      <section><h2>{t(['Sélection Raxol', 'Raxol selection'])}</h2><div className="cartes">{selection(cat, (p) => p.marque === 'RAXOL', 8).map((p) => <Carte key={p.id} p={p} />)}</div></section>
      <section className="introuvable"><div><h2>{t(['Vous ne trouvez pas votre filtre ?', "Can't find your filter?"])}</h2><p>{t(["Envoyez-nous la marque, le modèle et le numéro de l'ancien filtre.", 'Send us the make, the model and the number on the old filter.'])}</p><a className="btn blanc" href="#/contact">{t(['Nous contacter', 'Contact us'])}</a></div><img src="/rendus/filtre.webp" alt="" loading="lazy" /></section>
      <ul className="raisons">{raisons.map(([i, n, x]) => <li key={i}><span><Icone n={i} t={28} /></span><div><strong>{t(n)}</strong><p>{t(x)}</p></div></li>)}</ul>
    </div> : <div className="cat-corps resultats-cat"><h1 className="nb" role="status">{cat.length ? t([`${res.length} produit${res.length > 1 ? 's' : ''}`, `${res.length} product${res.length > 1 ? 's' : ''}`]) : t(['Chargement…', 'Loading…'])}{q && t([` pour « ${q} »`, ` for “${q}”`])}</h1>
      <div className="cartes">{res.slice(0, max).map((p) => <Carte key={p.id} p={p} />)}</div>
      {!!cat.length && !res.length && <div className="vide"><p>{t(['Aucune référence trouvée. Vérifiez le numéro, ou envoyez-le nous et nous la cherchons.', 'No reference found. Check the number, or send it to us and we will look for it.'])}</p><a className="btn" href="#/contact">{t(['Nous contacter', 'Contact us'])}</a></div>}
      {res.length > max && <button className="btn contour plus" onClick={() => setNb({ cle, n: max + 24 })}>{t(['Afficher plus de produits', 'Show more products'])}</button>}</div>}
  </main>
}

export function PageProduit({ id, cat }: { id: number; cat: Produit[] }) {
  const t = useT()
  const [n, setN] = useState(1)
  const p = cat.find((x) => x.id === id)
  const proches = useMemo(() => (p ? selection(cat, (x) => x.type === p.type && x.marque === p.marque && x.id !== p.id, 4) : []), [cat, p])
  if (!p) return <main className="catalogue"><Bandeau /><div className="cat-corps"><p>{cat.length ? t(["Ce produit n'est plus au catalogue.", 'This product is no longer in the catalogue.']) : t(['Chargement…', 'Loading…'])}</p></div></main>
  return <main className="catalogue"><Bandeau><button className="revenir" onClick={() => (history.length > 1 ? history.back() : aller('catalogue'))}><Icone n="gauche" t={18} />{t(['Revenir', 'Back'])}</button></Bandeau>
    <div className="cat-corps"><section className="fiche"><div className="fiche-photo"><Photo p={p} /></div><div><h1>{p.nom}</h1><p className="fiche-type">{t(TYPES[p.type])}</p>
      <dl>{p.marque && <><dt>{t(['Marque', 'Brand'])}</dt><dd>{p.marque}</dd></>}<dt>{t(['Disponibilité', 'Availability'])}</dt><dd><Dispo id={p.id} /></dd></dl><p className="fiche-prix">{cfa(p.prix)}</p>
      <div className="fiche-act"><div className="qte"><button onClick={() => setN(Math.max(1, n - 1))} aria-label={t(['Moins', 'Less'])}>−</button><span aria-live="polite">{n}</span><button onClick={() => setN(Math.min(999, n + 1))} aria-label={t(['Plus', 'More'])}>+</button></div><button className="btn" onClick={() => ajouter(p, n)}>{t(['Ajouter à la commande', 'Add to the order'])}</button></div>
      <p className="note">{t(["Vérifiez la référence avec le carnet d'entretien ou avec notre équipe avant de commander.", 'Check the reference in the service book or with our team before ordering.'])}</p></div></section>
      {proches.length > 0 && <section><h2>{t(['Dans la même famille', 'In the same family'])}</h2><div className="cartes">{proches.map((x) => <Carte key={x.id} p={x} />)}</div></section>}</div></main>
}
