// Reçoit les images envoyées par src/dev/rendus.ts (vignettes) et src/dev/film.ts (film). Local uniquement.
// Usage : node scripts/recevoir-rendus.mjs [dossier des images du film]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const vignettes = fileURLToPath(new URL('../public/rendus/', import.meta.url))
const film = process.argv[2]
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  const nom = q.url.slice(1)
  const f = /^film\/([a-z]+)\/([a-z]+-\d{3}\.jpg)$/.exec(nom)
  const cible = f && film ? path.join(film, f[1], f[2]) : /^[a-z0-9-]+\.(webp|png)$/.test(nom) ? path.join(vignettes, nom) : null
  if (q.method !== 'POST' || !cible) return r.writeHead(400).end()
  const b = []
  q.on('data', (c) => b.push(c)).on('end', () => { fs.mkdirSync(path.dirname(cible), { recursive: true }); fs.writeFileSync(cible, Buffer.concat(b)); r.end('ok') })
}).listen(5199, '127.0.0.1')
