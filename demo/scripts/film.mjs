// Assemble le film d'ouverture à partir des images calculées par src/dev/film.ts. Demande ffmpeg.
//  1. node scripts/recevoir-rendus.mjs <dossier>   (et npm run dev dans une autre fenêtre)
//  2. dans la console du navigateur, sur http://localhost:5173 :
//       const m = await import('/src/dev/film.ts')
//       await m.filmer({ L: 1600, H: 900, n: 16, dossier: 'large' })
//       await m.filmer({ L: 540, H: 960, n: 14, dossier: 'haut' })
//  3. node scripts/film.mjs <dossier> [large ou haut]
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
const lancer = promisify(execFile)
const src = process.argv[2], sortie = fileURLToPath(new URL('../public/film/', import.meta.url))
const ORDRE = ['enseigne', 'huile', 'ligne', 'papier', 'filtre', 'moteur', 'entrepot', 'gamme'], IPS = 24, FONDU = 0.35
fs.mkdirSync(sortie, { recursive: true })
await Promise.all([['large', 25], ['haut', 26]].filter(([d]) => !process.argv[3] || d === process.argv[3]).map(async ([d, crf]) => {
  const n = ORDRE.map((p) => fs.readdirSync(path.join(src, d)).filter((f) => f.startsWith(p + '-')).length)
  const entrees = ORDRE.flatMap((p) => ['-framerate', String(IPS), '-i', path.join(src, d, p + '-%03d.jpg')])
  let filtre = '', t = 0, av = '[0:v]'
  for (let i = 1; i < ORDRE.length; i++) {
    t += n[i - 1] / IPS - FONDU
    filtre += `${av}[${i}:v]xfade=transition=fade:duration=${FONDU}:offset=${t.toFixed(3)}[x${i}];`
    av = `[x${i}]`
  }
  filtre += `${av}format=yuv420p[v]`
  const f = path.join(sortie, `film-${d}`)
  await lancer('ffmpeg', ['-v', 'error', '-y', ...entrees, '-filter_complex', filtre, '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(crf), '-maxrate', d === 'large' ? '2600k' : '1300k', '-bufsize', '5000k', '-movflags', '+faststart', '-an', f + '.mp4'])
  // L'image d'attente est la toute première image : aucun saut quand la lecture démarre.
  await lancer('ffmpeg', ['-v', 'error', '-y', '-i', f + '.mp4', '-frames:v', '1', '-quality', '80', f + '.webp'])
  console.log(d, n.join('+'), (fs.statSync(f + '.mp4').size / 1e6).toFixed(1) + ' Mo')
}))
