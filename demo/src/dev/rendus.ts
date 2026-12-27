// Outil de développement : fabrique les vignettes de public/rendus à partir des scènes 3D.
// Lancer « node scripts/recevoir-rendus.mjs », puis dans la console : (await import('/src/dev/rendus.ts')).tout()
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { creerMaquette } from '../three/maquette'
import { bidon, filtre } from '../three/stage'
import { logoCanvas } from '../lib/logo'

const toile = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h })
async function envoyer(nom: string, c: HTMLCanvasElement, type = 'image/webp') {
  const b = await new Promise<Blob>((r) => c.toBlob((x) => r(x!), type, 0.86))
  await fetch('http://127.0.0.1:5199/' + nom, { method: 'POST', body: await b.arrayBuffer() })
}
export async function tout() {
  await document.fonts.load("italic 800 40px 'Saira Variable'")
  await document.fonts.load("800 40px 'Saira Variable'")
  for (const jeu of ['activites', 'solutions'] as const) {
    const gl = toile(10, 10)
    const m = creerMaquette(gl, { jeu, reduit: true })
    await new Promise((r) => setTimeout(r, 300))
    for (let i = -1; i < 6; i++) {
      const [w, h] = i < 0 ? [1400, 960] : [1400, 900]
      m.photo(i, w, h, i < 0 ? 1 : 2.3)
      const c = toile(w, h), g = c.getContext('2d')!
      if (i >= 0) { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, jeu === 'activites' ? '#bfe0e6' : '#dfe3e4'); d.addColorStop(1, '#f4f1e8'); g.fillStyle = d; g.fillRect(0, 0, w, h) }
      g.drawImage(gl, 0, 0)
      await envoyer(`${jeu}-${i < 0 ? 'ensemble' : i}.webp`, c)
    }
    if (jeu === 'solutions') {
      // Fond jaune ton sur ton pour l'e-catalogue et la connexion
      m.photo(-1, 1600, 1600, 2.1)
      const c = toile(1600, 1600), g = c.getContext('2d')!
      g.fillStyle = '#ddd'; g.fillRect(0, 0, 1600, 1600)
      g.filter = 'grayscale(1) contrast(1.05) brightness(1.12)'
      g.drawImage(gl, 0, 0)
      g.filter = 'none'
      g.globalCompositeOperation = 'multiply'
      g.fillStyle = '#ffb81c'; g.fillRect(0, 0, 1600, 1600)
      g.globalCompositeOperation = 'source-over'
      const d = g.createLinearGradient(0, 0, 1600, 1600)
      d.addColorStop(0, 'rgba(255,184,28,.3)'); d.addColorStop(1, 'rgba(214,128,0,.35)')
      g.fillStyle = d; g.fillRect(0, 0, 1600, 1600)
      await envoyer('fond-jaune.webp', c)
    }
    m.detruire()
  }
  const blanc = await logoCanvas('ffffff')
  for (const nom of ['bidon', 'filtre'] as const) {
    const gl = toile(1000, 1000)
    const r = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true })
    r.toneMapping = THREE.NeutralToneMapping
    const s = new THREE.Scene()
    s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
    s.environmentIntensity = 0.75
    const l = new THREE.DirectionalLight(0xffffff, 1.7)
    l.position.set(-4, 6, 8)
    s.add(l)
    const o = nom === 'bidon' ? bidon(blanc).g : filtre(blanc, false).g
    s.add(o)
    if (nom === 'filtre') o.children.slice(1, 4).forEach((c) => (c.visible = false))
    if (nom === 'filtre') { o.children[4].position.y = -0.82; o.children[5].position.y = -0.97 }
    o.rotation.set(0.12, -0.42, 0)
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    if (nom === 'filtre') o.position.y = 0.25
    cam.position.z = nom === 'bidon' ? 8.2 : 6.4
    r.render(s, cam)
    const c = toile(1000, 1000)
    c.getContext('2d')!.drawImage(gl, 0, 0)
    await envoyer(nom + '.webp', c)
    r.dispose()
  }
  for (const [nom, encre, barre, texte] of [['blanc', 'ffffff', '#ffb81c', '#17181a'], ['noir', '17181a', '#17181a', '#ffb81c'], ['mono', '17181a', '#17181a', '#ffb81c']]) {
    const src = await logoCanvas(encre)
    if (nom === 'mono') { const g = src.getContext('2d')!; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#17181a'; g.fillRect(0, 0, src.width, src.height) }
    const c = toile(1284, 580), g = c.getContext('2d')!
    g.drawImage(src, 0, 0)
    g.fillStyle = barre; g.fillRect(6, 464, 1268, 110)
    g.fillStyle = texte
    g.font = "600 88px 'Saira Variable', sans-serif"
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.letterSpacing = '10px'
    g.fillText("CÔTE D'IVOIRE", 640, 523)
    await envoyer(`logo-${nom}.png`, c, 'image/png')
  }
  return 'ok'
}
