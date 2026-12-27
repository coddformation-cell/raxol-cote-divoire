import { useEffect, useRef, useState } from 'react'
import { cfa } from '../lib/store'

export type Point = { nom: string; ventes: number; encaisse: number }
const court = (n: number) => (n >= 1e6 ? (n / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' M' : n >= 1000 ? Math.round(n / 1000) + ' k' : String(n))
const SERIES = [['ventes', 'Ventes', '#2f5fb3'], ['encaisse', 'Encaissé', '#c98500']] as const

export default function Courbe({ points }: { points: Point[] }) {
  const boite = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(700)
  const [i, setI] = useState<number | null>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)))
    o.observe(boite.current!)
    return () => o.disconnect()
  }, [])
  const H = 270, g = 52, d = 12, h = 12, b = 30
  const max = Math.max(1, ...points.map((p) => p.ventes))
  const pas0 = 10 ** Math.floor(Math.log10(max / 3))
  const pas = [1, 2, 2.5, 5, 10].map((k) => k * pas0).find((k) => max / k <= 4) ?? pas0 * 10
  const haut = Math.ceil(max / pas) * pas
  const x = (k: number) => g + (k * (W - g - d)) / Math.max(1, points.length - 1)
  const y = (v: number) => h + (1 - v / haut) * (H - h - b)
  const saut = Math.max(1, Math.ceil(points.length / (W / 85)))
  const actif = i !== null && points[i] ? i : null
  return (
    <div className="courbe" ref={boite}>
      <ul className="legende">{SERIES.map(([k, n, c]) => <li key={k}><i style={{ background: c }} />{n}</li>)}</ul>
      <svg width={W} height={H} role="img" tabIndex={0} aria-label="Ventes et encaissements par période. Utilisez les flèches pour lire chaque valeur."
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.min(points.length - 1, Math.max(0, Math.round((((e.clientX - r.left) * W / r.width - g) / (W - g - d)) * (points.length - 1))))) }}
        onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
        onKeyDown={(e) => { const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (s) { e.preventDefault(); setI((v) => Math.min(points.length - 1, Math.max(0, (v ?? points.length - 1) + s))) } }}>
        {Array.from({ length: Math.round(haut / pas) + 1 }, (_, k) => k * pas).map((v) => <g key={v}><line x1={g} x2={W - d} y1={y(v)} y2={y(v)} stroke="#e1e5e6" /><text x={g - 8} y={y(v) + 4} textAnchor="end">{court(v)}</text></g>)}
        {points.map((p, k) => (points.length - 1 - k) % saut === 0 && x(k) > g + 12 && <text key={k} x={x(k)} y={H - 8} textAnchor={k === points.length - 1 ? 'end' : 'middle'}>{p.nom}</text>)}
        {actif !== null && <line x1={x(actif)} x2={x(actif)} y1={h} y2={H - b} stroke="#17181a" />}
        {SERIES.map(([k, , c]) => <g key={k}><polyline fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round" points={points.map((p, j) => `${x(j)},${y(p[k])}`).join(' ')} />
          {actif !== null && <circle cx={x(actif)} cy={y(points[actif][k])} r="5" fill={c} stroke="#fff" strokeWidth="2" />}</g>)}
      </svg>
      {actif !== null && <div className="bulle" role="status" style={{ left: Math.min(W - 190, Math.max(0, x(actif) + (x(actif) > W / 2 ? -200 : 14))) }}><strong>{points[actif].nom}</strong>{SERIES.map(([k, n, c]) => <span key={k}><i style={{ background: c }} />{n}<b>{cfa(points[actif][k])}</b></span>)}</div>}
      <details><summary>Voir les chiffres en tableau</summary><div className="defile"><table><thead><tr><th>Période</th><th className="n">Ventes</th><th className="n">Encaissé</th></tr></thead><tbody>{[...points].reverse().map((p, k) => <tr key={k}><td>{p.nom}</td><td className="n">{cfa(p.ventes)}</td><td className="n">{cfa(p.encaisse)}</td></tr>)}</tbody></table></div></details>
    </div>
  )
}
