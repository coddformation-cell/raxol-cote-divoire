import type { Vente } from './store'
import { cfa, total } from './store'

export type Rapport = { titre: string; periode: string; ventes: Vente[]; resume: [string, string][]; alertes: { nom: string; stock: number }[] }
const jour = (d: number) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const NOTE = 'Données fictives de démonstration'

export async function exporterExcel(r: Rapport) {
  const { default: ecrire } = await import('write-excel-file/browser')
  const t = (l: string[]) => l.map((value) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#FFB81C' }))
  const ventes = [
    t(['N°', 'Date', 'Client', 'Produit', 'Quantité', 'Prix unitaire (CFA)', 'Montant (CFA)', 'Paiement', 'Saisi par']),
    ...r.ventes.flatMap((v) => v.lignes.map((l) => [
      { value: v.no }, { value: jour(v.date) }, { value: v.client }, { value: l.nom }, { value: l.qte },
      { value: l.prix, format: '#,##0' }, { value: l.prix * l.qte, format: '#,##0' }, { value: v.mode }, { value: v.par },
    ])),
  ]
  const resume = [t([r.titre, r.periode]), ...r.resume.map((l) => l.map((value) => ({ value }))), [{ value: NOTE }]]
  const stock = [t(['Produit', 'Stock restant']), ...r.alertes.map((a) => [{ value: a.nom }, { value: a.stock }])]
  await ecrire([
    { data: resume, sheet: 'Résumé', columns: [{ width: 34 }, { width: 28 }] },
    { data: ventes, sheet: 'Ventes', columns: [8, 18, 26, 42, 10, 20, 18, 16, 16].map((width) => ({ width })) },
    { data: stock, sheet: 'Stock à commander', columns: [{ width: 46 }, { width: 14 }] },
  ]).toFile('rapport-raxol-demo.xlsx')
}

export async function exporterWord(r: Rapport) {
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, HeadingLevel, WidthType } = await import('docx')
  const tableau = (lignes: string[][]) => new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: lignes.map((l, i) => new TableRow({ tableHeader: i === 0, children: l.map((c) => new TableCell({ margins: { top: 60, bottom: 60, left: 100, right: 100 }, children: [new Paragraph(c)] })) })),
  })
  const titre = (t: string) => new Paragraph({ text: t, heading: HeadingLevel.HEADING_2, spacing: { before: 300, after: 120 } })
  const doc = new Document({ sections: [{ children: [
    new Paragraph({ text: r.titre, heading: HeadingLevel.HEADING_1 }),
    new Paragraph(`${r.periode}. ${NOTE}.`),
    titre('Résumé'), tableau([['Indicateur', 'Valeur'], ...r.resume]),
    titre('Produits à commander'), tableau([['Produit', 'Stock restant'], ...r.alertes.map((a) => [a.nom, String(a.stock)])]),
    titre('40 dernières ventes'), tableau([['N°', 'Date', 'Client', 'Montant', 'Paiement'], ...r.ventes.slice(0, 40).map((v) => [String(v.no), jour(v.date), v.client, cfa(total(v.lignes)), v.mode])]),
  ] }] })
  const url = URL.createObjectURL(await Packer.toBlob(doc))
  const a = document.createElement('a')
  a.href = url
  a.download = 'rapport-raxol-demo.docx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/** Liste de prix d'une famille du catalogue. */
export async function exporterTarif(titre: string, produits: { nom: string; marque: string; prix: number }[], entetes: string[]) {
  const { default: ecrire } = await import('write-excel-file/browser')
  const data = [
    entetes.map((value) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#FFB81C' })),
    ...produits.map((p) => [{ value: p.nom }, { value: p.marque }, { value: p.prix, format: '#,##0' }]),
  ]
  await ecrire([{ data, sheet: titre.slice(0, 31), columns: [{ width: 48 }, { width: 18 }, { width: 14 }] }]).toFile('raxol-' + titre.normalize('NFD').replace(/[^a-zA-Z ]/g, '').trim().replace(/ +/g, '-').toLowerCase() + '.xlsx')
}
