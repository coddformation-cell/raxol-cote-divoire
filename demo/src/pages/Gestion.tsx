import { useMemo, useState, type FormEvent } from 'react'
import { useCompte, deconnecter } from '../lib/compte'
import { aller, useRoute } from '../lib/route'
import { classerMessage, MODES, SEUIL, JOUR, cfa, chercher, debutJour, enregistrerVente, initialiser, receptionner, stockDe, total, useEtat, type Commande, type Ligne, type Mode, type Produit, type Vente } from '../lib/store'
import { exporterExcel, exporterWord, type Rapport } from '../lib/exports'
import Courbe, { type Point } from './Courbe'
import './gestion.css'

const heure = (d: number) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const encaisse = (v: Vente[]) => v.filter((x) => x.mode !== 'À crédit').reduce((s, x) => s + total(x.lignes), 0)
const montant = (v: Vente[]) => v.reduce((s, x) => s + total(x.lignes), 0)

export default function Gestion({ cat }: { cat: Produit[] }) {
  const { id: role } = useRoute(), { equipe } = useCompte(), etat = useEtat()
  const attente = etat ? etat.commandes.filter((c) => !c.traitee).length + (etat.messages?.length ?? 0) : 0
  const nom = role === 'pdg' ? 'pdg' : role === 'clients' ? 'clients' : 'secretariat'
  return (
    <div className="gestion">
      <header className="g-tete">
        <a href="#/"><img src="/rendus/logo-noir.png" width="1284" height="580" alt="RAXOL, retour au site" /></a>
        <nav aria-label="Compte">
          <a href="#/gestion/secretariat" aria-current={nom === 'secretariat' ? 'page' : undefined}>Secrétariat{attente > 0 && <b>{attente}</b>}</a>
          {equipe?.role !== 'secretariat' && <a href="#/gestion/clients" aria-current={nom === 'clients' ? 'page' : undefined}>Clients</a>}
          {equipe?.role === 'pdg' && <a href="#/gestion/pdg" aria-current={nom === 'pdg' ? 'page' : undefined}>PDG</a>}
        </nav>
        <div className="retour"><a href="#/">Voir le site</a><button onClick={() => { deconnecter(); aller('equipe') }}>Se déconnecter</button></div>
      </header>
      <p className="bandeau">Démonstration : ventes, clients et stocks sont fictifs. Vous êtes connecté comme {equipe?.nom}.</p>
      {!etat || !cat.length ? <p className="chargement">Chargement des ventes…</p> : nom === 'pdg' ? <Pdg cat={cat} /> : nom === 'clients' ? <Clients /> : <Secretariat cat={cat} />}
      <footer className="g-pied"><button className="bouton contour" onClick={() => { if (confirm('Effacer les ventes de test et recharger les données de démonstration ?')) initialiser(cat, true) }}>Réinitialiser la démo</button></footer>
    </div>
  )
}

function Secretariat({ cat }: { cat: Produit[] }) {
  const etat = useEtat()!, { equipe } = useCompte()
  const attente = etat.commandes.filter((c) => !c.traitee)
  const [q, setQ] = useState('')
  const [lignes, setLignes] = useState<Ligne[]>([])
  const [client, setClient] = useState('')
  const [mode, setMode] = useState<Mode>('Espèces')
  const [cmd, setCmd] = useState<number>()
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const res = useMemo(() => (q.trim().length > 1 ? chercher(cat, q).slice(0, 6) : []), [cat, q])
  const ajouter = (p: Produit) => {
    setLignes((l) => l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? { ...x, qte: x.qte + 1 } : x)) : [...l, { id: p.id, nom: p.nom, type: p.type, prix: p.prix, qte: 1 }])
    setQ('')
    setMsg(null)
  }
  const traiter = (c: Commande) => { setLignes(c.lignes); setClient(c.client); setCmd(c.no); setMsg(null); scrollTo({ top: 0 }) }
  const valider = (e: FormEvent) => {
    e.preventDefault()
    const err = enregistrerVente({ client: client.trim() || 'Client comptoir', par: equipe?.nom ?? 'Équipe', mode, lignes }, cmd)
    if (err) return setMsg({ ok: false, t: err })
    setMsg({ ok: true, t: `Vente enregistrée : ${cfa(total(lignes))}. Le stock et le compte du PDG sont à jour.` })
    setLignes([]); setClient(''); setCmd(undefined); setMode('Espèces')
  }
  const jour = etat.ventes.filter((v) => v.date >= debutJour(Date.now())).reverse()
  return (
    <main className="g-corps deux">
      <section className="bloc vente">
        <h1>{cmd ? `Commande n° ${cmd}` : 'Nouvelle vente'}</h1>
        {msg && <p className={'message ' + (msg.ok ? 'ok' : 'ko')} role="status">{msg.t} {msg.ok && equipe?.role === 'pdg' && <a href="#/gestion/pdg">Voir côté PDG</a>}</p>}
        <label className="champ">Ajouter un produit<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Référence ou nom, par exemple 5W40" autoComplete="off" /></label>
        {res.length > 0 && <ul className="resultats">{res.map((p) => { const s = stockDe(etat, p.id); return <li key={p.id}><button disabled={!s} onClick={() => ajouter(p)}><span>{p.nom}</span><span>{s ? `${s} en stock` : 'Épuisé'}</span><strong>{cfa(p.prix)}</strong></button></li> })}</ul>}
        <form onSubmit={valider}>
          {lignes.length === 0 ? <p className="note vide-ligne">Cherchez un produit pour commencer la vente.</p> : <ul className="lignes">{lignes.map((l) => <li key={l.id}><div><strong>{l.nom}</strong><span>{cfa(l.prix)}, stock {stockDe(etat, l.id)}</span></div>
            <div className="qte"><button type="button" aria-label={'Retirer un ' + l.nom} onClick={() => setLignes(lignes.flatMap((x) => (x.id !== l.id ? [x] : x.qte > 1 ? [{ ...x, qte: x.qte - 1 }] : [])))}>−</button><span>{l.qte}</span><button type="button" aria-label={'Ajouter un ' + l.nom} onClick={() => setLignes(lignes.map((x) => (x.id === l.id ? { ...x, qte: x.qte + 1 } : x)))}>+</button></div></li>)}</ul>}
          <div className="formulaire">
            <label>Client<input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client comptoir" maxLength={60} /></label>
            <label>Paiement<select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
          </div>
          <p className="total"><span>Total</span><strong>{cfa(total(lignes))}</strong></p>
          <button className="bouton jaune large" disabled={!lignes.length}>Enregistrer la vente</button>
        </form>
      </section>
      <div className="pile">
        <section className="bloc"><h2>Commandes du site</h2>
          {attente.length === 0 ? <p className="note">Aucune commande en attente. Passez-en une depuis le site pour la voir arriver ici.</p> : <ul className="liste">{attente.map((c) => <li key={c.no}><div><strong>{c.client}</strong><span>{c.tel}, {cfa(total(c.lignes))}</span></div><button className="bouton contour" onClick={() => traiter(c)}>Traiter</button></li>)}</ul>}
        </section>
        {!!etat.messages?.length && <section className="bloc"><h2>Messages reçus</h2><ul className="liste messages">{etat.messages.map((m) => <li key={m.no}><div><strong>{m.sujet}</strong><span>{m.nom}, {m.tel}, {m.email}</span><p>{m.texte}</p></div><button className="bouton contour" onClick={() => classerMessage(m.no)}>Classer</button></li>)}</ul></section>}
        <Reception cat={cat} />
        <section className="bloc"><h2>Ventes du jour</h2>
          {jour.length === 0 ? <p className="note">Aucune vente enregistrée aujourd'hui.</p> : <ul className="liste">{jour.slice(0, 8).map((v) => <li key={v.no}><div><strong>{v.client}</strong><span>{heure(v.date)}, {v.mode}</span></div><strong>{cfa(total(v.lignes))}</strong></li>)}</ul>}
        </section>
      </div>
    </main>
  )
}

function Clients() {
  const { clients } = useCompte(), etat = useEtat()!
  return <main className="g-corps"><h1>Comptes clients</h1><section className="bloc" style={{ marginTop: '1.25rem' }}>
    {!clients.length ? <p className="note">Aucun client inscrit pour l'instant. Créez un compte depuis le site pour le voir ici.</p> : <div className="defile"><table><thead><tr><th>Client</th><th>Profil</th><th>Activité</th><th>Ville</th><th>Téléphone</th><th>E-mail</th><th>Inscrit le</th><th className="n">Commandes</th></tr></thead>
      <tbody>{[...clients].reverse().map((c) => <tr key={c.id}><td>{c.prenom} {c.nom}{c.societe && ', ' + c.societe}</td><td>{c.profil}</td><td>{c.activite || 'Non précisée'}</td><td>{c.ville}</td><td>{c.tel}</td><td>{c.email}</td><td>{new Date(c.cree).toLocaleDateString('fr-FR')}</td><td className="n">{etat.commandes.filter((x) => x.compte === c.id).length}</td></tr>)}</tbody></table></div>}
  </section></main>
}

function Reception({ cat }: { cat: Produit[] }) {
  const etat = useEtat()!
  const vides = cat.filter((p) => stockDe(etat, p.id) <= SEUIL).sort((a, b) => stockDe(etat, a.id) - stockDe(etat, b.id))
  const [id, setId] = useState(0)
  const [ok, setOk] = useState('')
  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const p = cat.find((x) => x.id === Number(f.get('id')))
    const n = Number(f.get('qte'))
    if (!p || !(n > 0)) return
    receptionner(p.id, n)
    setOk(`${n} × ${p.nom} ajoutés au stock.`)
    setId(0)
  }
  return <section className="bloc"><h2>Livraison reçue</h2>
    <form className="formulaire reception" onSubmit={envoyer}>
      <label>Produit à réapprovisionner<select name="id" value={id || vides[0]?.id} onChange={(e) => setId(+e.target.value)}>{vides.map((p) => <option key={p.id} value={p.id}>{p.nom} (stock {stockDe(etat, p.id)})</option>)}</select></label>
      <label>Quantité<input name="qte" type="number" min="1" max="999" defaultValue="10" required /></label>
      <button className="bouton contour">Ajouter au stock</button>
    </form>
    {ok && <p className="message ok" role="status">{ok}</p>}
  </section>
}

const PERIODES = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois']] as const
function Pdg({ cat }: { cat: Produit[] }) {
  const etat = useEtat()!
  const [n, setN] = useState<number>(30)
  const [etatExport, setEtatExport] = useState('')
  const auj = debutJour(Date.now())
  const debut = debutJour(auj - (n - 1) * JOUR + JOUR / 2)
  const avant = debutJour(debut - n * JOUR + JOUR / 2)
  const dans = etat.ventes.filter((v) => v.date >= debut)
  const prec = etat.ventes.filter((v) => v.date >= avant && v.date < debut)
  const duJour = etat.ventes.filter((v) => v.date >= auj)
  const evo = encaisse(prec) ? Math.round((encaisse(dans) / encaisse(prec) - 1) * 100) : null
  const bas = cat.map((p) => ({ p, s: stockDe(etat, p.id) })).filter((x) => x.s <= SEUIL).sort((a, b) => a.s - b.s)
  const zero = bas.filter((x) => x.s === 0).length
  const taille = n > 30 ? 7 : 1
  const points: Point[] = []
  for (let j = Math.ceil(n / taille) - 1; j >= 0; j--) {
    const a = debutJour(auj - ((j + 1) * taille - 1) * JOUR + JOUR / 2), z = debutJour(a + taille * JOUR + JOUR / 2)
    const v = etat.ventes.filter((x) => x.date >= a && x.date < z)
    points.push({ nom: new Date(a).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), ventes: montant(v), encaisse: encaisse(v) })
  }
  const parProduit = new Map<string, number>()
  dans.forEach((v) => v.lignes.forEach((l) => parProduit.set(l.nom, (parProduit.get(l.nom) || 0) + l.prix * l.qte)))
  const top = [...parProduit].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const periode = `Du ${new Date(debut).toLocaleDateString('fr-FR')} au ${new Date(auj).toLocaleDateString('fr-FR')}`
  const rapport = (): Rapport => ({ titre: "Rapport des ventes RAXOL Côte d'Ivoire", periode, ventes: [...dans].reverse(), alertes: bas.map((x) => ({ nom: x.p.nom, stock: x.s })),
    resume: [['Ventes', cfa(montant(dans))], ['Argent encaissé', cfa(encaisse(dans))], ['Ventes à crédit', cfa(montant(dans) - encaisse(dans))], ['Nombre de ventes', String(dans.length)], ['Produits épuisés', String(zero)], ['Produits à commander', String(bas.length)]] })
  const exporter = async (f: (r: Rapport) => Promise<void>, nom: string) => {
    setEtatExport(`Préparation du fichier ${nom}…`)
    try { await f(rapport()); setEtatExport(`Fichier ${nom} téléchargé.`) } catch { setEtatExport(`Le fichier ${nom} n'a pas pu être créé. Réessayez.`) }
  }
  return (
    <main className="g-corps">
      <div className="pdg-tete"><div><h1>Situation de l'entreprise</h1><p className="note">{periode}</p></div>
        <div className="actions">
          <div className="segment" role="group" aria-label="Période">{PERIODES.map(([v, t]) => <button key={v} aria-pressed={n === v} onClick={() => setN(v)}>{t}</button>)}</div>
          <div className="exports"><button className="bouton contour" onClick={() => print()}>PDF</button><button className="bouton contour" onClick={() => exporter(exporterExcel, 'Excel')}>Excel</button><button className="bouton contour" onClick={() => exporter(exporterWord, 'Word')}>Word</button></div>
        </div></div>
      <p className="note etat-export" role="status">{etatExport}</p>
      <div className="chiffres">
        <div className="principal"><span>Argent encaissé</span><strong>{cfa(encaisse(dans))}</strong><span>{evo === null ? '' : `${evo >= 0 ? '+' : '−'}${Math.abs(evo)} % par rapport à la période précédente`}</span></div>
        <div><span>Encaissé aujourd'hui</span><strong>{cfa(encaisse(duJour))}</strong><span>{duJour.length} vente{duJour.length > 1 ? 's' : ''}</span></div>
        <div><span>Ventes à crédit</span><strong>{cfa(montant(dans) - encaisse(dans))}</strong><span>à encaisser</span></div>
        <div className={zero ? 'alerte' : ''}><span>Produits épuisés</span><strong>{zero}</strong><span>{bas.length - zero} autres presque épuisés</span></div>
      </div>
      <div className="deux pdg">
        <section className="bloc"><h2>Ventes et argent encaissé, par {taille === 7 ? 'semaine' : 'jour'}</h2><Courbe points={points} /></section>
        <section className="bloc"><h2>À commander</h2><ul className="liste defile-liste" tabIndex={0} aria-label="Produits à commander">{bas.map(({ p, s }) => <li key={p.id}><strong>{p.nom}</strong><span className={'etat ' + (s ? 'bas' : 'zero')}>{s ? `Reste ${s}` : 'Épuisé'}</span></li>)}</ul></section>
        <section className="bloc"><h2>Dernières ventes</h2><div className="defile"><table><thead><tr><th>Date</th><th>Client</th><th>Paiement</th><th>Saisi par</th><th className="n">Montant</th></tr></thead><tbody>{[...etat.ventes].reverse().slice(0, 8).map((v) => <tr key={v.no}><td>{heure(v.date)}</td><td>{v.client}</td><td>{v.mode}</td><td>{v.par}</td><td className="n">{cfa(total(v.lignes))}</td></tr>)}</tbody></table></div></section>
        <section className="bloc"><h2>Meilleures ventes</h2><ul className="barres">{top.map(([nom, v]) => <li key={nom} title={`${nom} : ${cfa(v)}`}><span>{nom}</span><b>{cfa(v)}</b><i style={{ width: (v / top[0][1]) * 100 + '%' }} /></li>)}</ul></section>
      </div>
    </main>
  )
}
