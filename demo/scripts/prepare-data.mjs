// Allège le relevé du catalogue pour la démo : node scripts/prepare-data.mjs
import fs from 'node:fs'
const src = JSON.parse(fs.readFileSync(new URL('../../catalog-list.json', import.meta.url)))
const type = (t) => {
  if (/REFROID/i.test(t)) return 'Liquides de refroidissement'
  if (/HYDRAA? |ATF|HUILE (DE )?(MOTEUR|BOITE)|\d+W\d+|ECO.?(SPRINT|RUN|FLOW)|TIGER/i.test(t)) return 'Huiles'
  if (/GASOIL|CARBURANT|FUEL|\b(SN|FF|FS)\s?\d/i.test(t)) return 'Filtres à gasoil'
  if (/HYDRAUL|\bSH\s?\d/i.test(t)) return 'Filtres hydrauliques'
  if (/\bAIR\b|\b(SA|AF)\s?\d/i.test(t)) return 'Filtres à air'
  if (/HUILE|OIL|\b(SO|LF)\s?\d/i.test(t)) return 'Filtres à huile'
  return 'Autres références'
}
const marque = { raxol: 'RAXOL', 'step-filters': 'STEP Filters', 'fleetguard-filters': 'Fleetguard', 'hifi-filters': 'HIFI', lukoil: 'Lukoil' }
const seen = new Set()
const out = []
for (const p of src) {
  const id = (p.url.match(/\/(\d+)-/) || [])[1]
  const prix = Number(String(p.price).replace(/\D/g, ''))
  if (!id || !prix || seen.has(id)) continue
  seen.add(id)
  const cat = (p.url.match(/boutique\/([^/]+)\//) || [])[1]
  const slug = p.url.split('/').pop().replace(/^\d+-|\.html$/g, '')
  const long = slug.replace(/-/g, ' ').toUpperCase()
  // Beaucoup de titres sont tronqués ou génériques : la référence se trouve souvent dans l'adresse
  const nom = /\.\.\.|…/.test(p.title) || (!/\d/.test(p.title) && /\d/.test(long)) ? long : p.title.replace(/\s+/g, ' ').trim()
  const image = /default/.test(p.image) && /fr-default/.test(p.image) ? '' : p.image.replace('/assets/reference/products/', '/produits/')
  out.push({ id: +id, nom, prix, image, type: type(nom + ' ' + p.title), marque: marque[cat] || '' })
}
fs.writeFileSync(new URL('../public/catalogue.json', import.meta.url), JSON.stringify(out))
const n = {}; out.forEach((p) => (n[p.type] = (n[p.type] || 0) + 1)); console.log(out.length, n)
