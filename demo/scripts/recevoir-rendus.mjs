// Reçoit les vignettes envoyées par src/dev/rendus.ts et les écrit dans public/rendus. Local uniquement.
import http from 'node:http'
import fs from 'node:fs'
const dossier = new URL('../public/rendus/', import.meta.url)
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  const nom = q.url.slice(1)
  if (q.method !== 'POST' || !/^[a-z0-9-]+\.(webp|png)$/.test(nom)) return r.writeHead(400).end()
  const b = []
  q.on('data', (c) => b.push(c)).on('end', () => { fs.writeFileSync(new URL(nom, dossier), Buffer.concat(b)); r.end('ok') })
}).listen(5199, '127.0.0.1')
