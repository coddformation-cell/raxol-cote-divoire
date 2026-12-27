import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { logoCanvas } from '../lib/logo'

const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
/** Avancement lissé entre deux repères du défilement. */
const seg = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function polyArrondi(chemin: THREE.Path, pts: [number, number, number][]) {
  const n = pts.length
  pts.forEach(([x, y, r], i) => {
    const [px, py] = pts[(i + n - 1) % n]
    const [nx, ny] = pts[(i + 1) % n]
    const lp = Math.hypot(px - x, py - y), ln = Math.hypot(nx - x, ny - y)
    const a = [x + ((px - x) / lp) * r, y + ((py - y) / lp) * r]
    const b = [x + ((nx - x) / ln) * r, y + ((ny - y) / ln) * r]
    if (i === 0) chemin.moveTo(a[0], a[1])
    else chemin.lineTo(a[0], a[1])
    chemin.quadraticCurveTo(x, y, b[0], b[1])
  })
  chemin.closePath()
}

function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function etiquette(logo: HTMLCanvasElement) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1100
  const g = c.getContext('2d')!
  g.beginPath()
  g.roundRect(0, 0, 1024, 1100, 50)
  g.clip()
  g.fillStyle = '#2b2d30'
  g.fillRect(0, 0, 1024, 1100)
  // Chevrons, repris du X du logo
  const chevron = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col
    g.beginPath()
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + h / 2, y + h / 2); g.lineTo(x + w, y + h)
    g.lineTo(x, y + h); g.lineTo(x + h / 2, y + h / 2)
    g.fill()
  }
  chevron(560, 690, 130, 410, '#3b3e42')
  chevron(720, 690, 130, 410, '#ffb81c')
  g.drawImage(logo, 90, 80, 844, 297)
  g.fillStyle = '#fff'
  g.font = "italic 700 92px 'Saira Variable', sans-serif"
  g.fillText('ECO SPRINT', 90, 540)
  g.fillStyle = '#ffb81c'
  g.font = "italic 800 210px 'Saira Variable', sans-serif"
  g.fillText('5W40', 80, 735)
  g.fillStyle = '#fff'
  g.font = "500 54px 'Saira Variable', sans-serif"
  g.fillText('Huile moteur', 90, 850)
  g.fillText('5 litres', 90, 920)
  return texture(c)
}

export function bidon(logo: HTMLCanvasElement) {
  const g = new THREE.Group()
  const noir = new THREE.MeshPhysicalMaterial({ color: 0x1d1f22, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 })
  const jaune = new THREE.MeshPhysicalMaterial({ color: 0xf5b000, roughness: 0.35, clearcoat: 0.4 })
  const s = new THREE.Shape()
  polyArrondi(s, [
    [-1.15, -1.6, 0.18], [1.15, -1.6, 0.18], [1.15, 1.0, 0.38], [0.75, 1.62, 0.28],
    [-0.05, 1.62, 0.15], [-0.2, 1.36, 0.08], [-0.9, 1.36, 0.12], [-1.15, 0.85, 0.3],
  ])
  const trou = new THREE.Path()
  polyArrondi(trou, [[-0.12, 1.12, 0.12], [-0.02, 0.74, 0.12], [0.86, 0.74, 0.1], [0.86, 0.98, 0.1], [0.66, 1.28, 0.12], [0.02, 1.28, 0.1]])
  s.holes.push(trou)
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.75, bevelEnabled: true, bevelSize: 0.14, bevelOffset: -0.14, bevelThickness: 0.16, bevelSegments: 8, curveSegments: 14 })
  geo.translate(0, 0, -0.375)
  g.add(new THREE.Mesh(geo, noir))
  const mat = new THREE.MeshPhysicalMaterial({ map: etiquette(logo), roughness: 0.45, clearcoat: 0.3, transparent: true })
  for (const cote of [1, -1]) {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.93), mat)
    e.position.set(0, -0.44, cote * 0.538)
    if (cote < 0) e.rotation.y = Math.PI
    g.add(e)
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.42, 40), noir)
  col.position.set(-0.56, 1.5, 0)
  g.add(col)
  const huile = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshStandardMaterial({ color: 0xffa800, roughness: 0.1 }))
  huile.rotation.x = -Math.PI / 2
  huile.position.set(-0.56, 1.715, 0)
  g.add(huile)
  const bouchon = new THREE.Group()
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.36, 48), jaune)
  bouchon.add(cap)
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.03), jaune)
    n.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35)
    n.rotation.y = -a
    bouchon.add(n)
  }
  bouchon.position.set(-0.56, 1.74, 0)
  g.add(bouchon)
  return { g, bouchon }
}

export function filtre(logo: HTMLCanvasElement, horizontal: boolean) {
  const g = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: 0.9, roughness: 0.28, side: THREE.DoubleSide })
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 900
  const x = c.getContext('2d')!
  x.fillStyle = '#1b1d1f'
  x.fillRect(0, 0, 2048, 900)
  for (const cx of [512, 1536]) {
    x.save()
    x.translate(cx, 450)
    if (horizontal) x.rotate(Math.PI / 2)
    x.drawImage(logo, -300, -140, 600, 211)
    x.fillStyle = '#fff'
    x.font = "600 62px 'Saira Variable', sans-serif"
    x.textAlign = 'center'
    x.fillText('Filtre à huile', 0, 160)
    x.restore()
  }
  const tex = texture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.offset.x = 0.25
  const boitier = new THREE.Group()
  const peint = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide })
  boitier.add(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.7, 72, 1, true), peint))
  const profil = [[0, 0.24], [0.45, 0.24], [0.7, 0.16], [0.83, 0.03], [0.85, 0]].map(([a, b]) => new THREE.Vector2(a, b))
  const dome = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profil).getPoints(20), 72), new THREE.MeshPhysicalMaterial({ color: 0x1b1d1f, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }))
  dome.position.y = 0.85
  boitier.add(dome)

  class Helice extends THREE.Curve<THREE.Vector3> {
    getPoint(t: number, v = new THREE.Vector3()) {
      const a = t * Math.PI * 9
      return v.set(Math.cos(a) * 0.3, (t - 0.5) * 0.6, Math.sin(a) * 0.3)
    }
  }
  const ressort = new THREE.Mesh(new THREE.TubeGeometry(new Helice(), 160, 0.035, 10), metal)

  const papier = new THREE.Group()
  const etoile = new THREE.Shape()
  const plis = 44
  for (let i = 0; i <= plis * 2; i++) {
    const a = (i / (plis * 2)) * Math.PI * 2
    const r = i % 2 ? 0.72 : 0.42
    if (i) etoile.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else etoile.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  const rond = new THREE.Path()
  rond.absarc(0, 0, 0.32, 0, Math.PI * 2, true)
  etoile.holes.push(rond)
  const pg = new THREE.ExtrudeGeometry(etoile, { depth: 1.3, bevelEnabled: false, curveSegments: 40 })
  pg.translate(0, 0, -0.65)
  pg.rotateX(Math.PI / 2)
  papier.add(new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.85, flatShading: true })))
  for (const y of [-0.67, 0.67]) {
    const an = new THREE.Shape()
    an.absarc(0, 0, 0.75, 0, Math.PI * 2)
    const h = new THREE.Path()
    h.absarc(0, 0, 0.31, 0, Math.PI * 2, true)
    an.holes.push(h)
    const ag = new THREE.ExtrudeGeometry(an, { depth: 0.05, bevelEnabled: false, curveSegments: 48 })
    ag.rotateX(Math.PI / 2)
    const m = new THREE.Mesh(ag, metal)
    m.position.y = y + 0.025
    papier.add(m)
  }

  const tc = document.createElement('canvas')
  tc.width = tc.height = 128
  const tg = tc.getContext('2d')!
  tg.fillStyle = '#fff'
  tg.fillRect(0, 0, 128, 128)
  tg.fillStyle = '#000'
  tg.beginPath()
  tg.arc(64, 64, 34, 0, 7)
  tg.fill()
  const trous = new THREE.CanvasTexture(tc)
  trous.wrapS = trous.wrapT = THREE.RepeatWrapping
  trous.repeat.set(9, 7)
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 1.3, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xb9bfc4, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide, alphaMap: trous, alphaTest: 0.5 }),
  )

  const embase = new THREE.Group()
  const plaque = new THREE.Shape()
  plaque.absarc(0, 0, 0.84, 0, Math.PI * 2)
  const centre = new THREE.Path()
  centre.absarc(0, 0, 0.24, 0, Math.PI * 2, true)
  plaque.holes.push(centre)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const t = new THREE.Path()
    t.absarc(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.075, 0, Math.PI * 2, true)
    plaque.holes.push(t)
  }
  const eg = new THREE.ExtrudeGeometry(plaque, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 40 })
  eg.rotateX(Math.PI / 2)
  embase.add(new THREE.Mesh(eg, metal))
  const joint = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 16, 72), new THREE.MeshStandardMaterial({ color: 0xd2451e, roughness: 0.6 }))
  joint.rotation.x = Math.PI / 2

  // [objet, position fermée, position ouverte] le long de l'axe
  const pieces: [THREE.Object3D, number, number][] = [
    [boitier, 0, 3.05], [ressort, 0.62, 1.62], [papier, -0.08, 0.35], [tube, -0.08, -1.2], [embase, -0.82, -2.2], [joint, -0.97, -2.85],
  ]
  pieces.forEach(([o]) => g.add(o))
  return { g, pieces }
}

export async function creerScene(canvas: HTMLCanvasElement, labels: HTMLElement[], reduit: boolean) {
  await document.fonts.load("800 40px 'Saira Variable'").catch(() => {})
  await document.fonts.load("italic 800 40px 'Saira Variable'").catch(() => {})
  const logo = await logoCanvas('ffffff')
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  rendu.toneMapping = THREE.NeutralToneMapping
  rendu.toneMappingExposure = 1
  const scene = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(rendu)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.75
  const cle = new THREE.DirectionalLight(0xffffff, 1.7)
  cle.position.set(-4, 6, 8)
  const contre = new THREE.DirectionalLight(0xffd58a, 2)
  contre.position.set(6, 3, -5)
  scene.add(cle, contre)
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
  cam.position.z = 12

  const b = bidon(logo)
  scene.add(b.g)
  const portrait = () => canvas.clientWidth / canvas.clientHeight < 0.95
  const f = filtre(logo, !portrait())
  const axe = new THREE.Group()
  axe.add(f.g)
  const cadre = new THREE.Group()
  cadre.add(axe)
  scene.add(cadre)

  // Filet d'huile recalculé à chaque image, du goulot jusqu'au bas de l'écran
  const NS = 48, NR = 14
  const fg = new THREE.CylinderGeometry(1, 1, 1, NR, NS, true)
  const filet = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ color: 0xe0a000, roughness: 0.08, clearcoat: 1, emissive: 0xb88400, emissiveIntensity: 0.3, side: THREE.DoubleSide }))
  filet.frustumCulled = false
  scene.add(filet)

  let cible = 0, p = 0, sx = 0, sy = 0, px = 0, py = 0, elan = 0, tour = 0, actif = true, raf = 0, mort = false
  let W = 0, H = 0, dernier = performance.now()
  const taille = () => {
    if (canvas.clientWidth === W && canvas.clientHeight === H) return
    W = canvas.clientWidth
    H = canvas.clientHeight
    rendu.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 1.5 : 1.75))
    rendu.setSize(W, H, false)
    cam.aspect = W / H
    cam.updateProjectionMatrix()
  }
  const v = new THREE.Vector3()
  const t0 = performance.now()

  const image = () => {
    raf = 0
    if (mort) return
    taille()
    const t = reduit ? 0 : (performance.now() - t0) / 1000
    const dt = Math.min(0.1, (performance.now() - dernier) / 1000)
    dernier = performance.now()
    p = reduit ? cible : p + (cible - p) * (1 - Math.exp(-dt * 8))
    sx += (px - sx) * (1 - Math.exp(-dt * 4))
    sy += (py - sy) * (1 - Math.exp(-dt * 4))
    tour += elan
    elan *= 0.94
    const large = 6.43 * cam.aspect
    const port = cam.aspect < 0.95

    // 1. Bidon : présentation, bascule, versement, sortie
    const bascule = seg(p, 0.14, 0.27), sortie = seg(p, 0.46, 0.56)
    const ech = port ? 0.72 : Math.min(1.32, large / 8.4)
    b.g.visible = sortie < 1
    b.g.scale.setScalar(ech * lerp(1, 0.86, bascule))
    b.g.position.set(
      lerp(port ? 0.25 : large * 0.285, port ? 0.7 : large * 0.2, bascule) + sortie * 3,
      lerp(port ? -1.55 : -0.3, port ? 1.0 : 1.05, bascule) + sortie * 6 + Math.sin(t * 1.1) * 0.05 * (1 - bascule),
      0,
    )
    b.g.rotation.set(sy * 0.12, lerp(-0.42 + sx * 0.3 + tour, Math.round(tour / 6.283) * 6.283 - 0.2, bascule), lerp(-0.05, 1.95, bascule))
    const dv = seg(p, 0.08, 0.17)
    b.bouchon.position.y = 1.74 + dv * 1.6
    b.bouchon.position.x = -0.56 - dv * 0.9
    b.bouchon.rotation.y = dv * 14
    b.bouchon.scale.setScalar(Math.max(0.001, 1 - seg(p, 0.15, 0.21)))
    b.bouchon.visible = p < 0.21

    // 2. Filet d'huile
    const coule = seg(p, 0.25, 0.31), fin = seg(p, 0.41, 0.47)
    filet.visible = coule > 0 && fin < 1
    if (filet.visible) {
      b.g.updateMatrixWorld()
      v.set(-0.62, 1.7, 0).applyMatrix4(b.g.matrixWorld)
      const pos = fg.attributes.position as THREE.BufferAttribute
      const bas = -3.9
      for (let j = 0; j <= NS; j++) {
        const k = lerp(fin, coule, j / NS)
        const chute = k * k
        const y = lerp(v.y, bas, chute)
        const cx = v.x - 0.55 * k + Math.sin(k * 7 - t * 5) * 0.025 * k
        const r = ech * lerp(0.2, 0.085, Math.sqrt(k)) * (1 + 0.12 * Math.sin(k * 22 - t * 9)) * (j === NS && coule < 1 ? 0.2 : 1)
        for (let i = 0; i <= NR; i++) {
          const a = (i / NR) * Math.PI * 2
          pos.setXYZ(j * (NR + 1) + i, cx + Math.cos(a) * r, y, v.z + Math.sin(a) * r)
        }
      }
      pos.needsUpdate = true
      fg.computeVertexNormals()
    }

    // 3. Filtre en vue éclatée
    const entree = seg(p, 0.5, 0.61), ouvre = seg(p, 0.62, 0.82)
    cadre.visible = entree > 0
    if (cadre.visible) {
      const e = port ? 0.62 : Math.min(1.12, large / 9.6)
      cadre.scale.setScalar(e * lerp(1.35, 1, ouvre))
      cadre.position.set(port ? lerp(0, -0.72, ouvre) : 0.6 * e * ouvre * 0.2, lerp(-6, port ? -0.55 : -0.35, entree), 0)
      cadre.rotation.set(sy * 0.1 + 0.12, (port ? 0.1 : -0.32) + sx * 0.18, port ? 0 : -0.06)
      axe.rotation.z = port ? 0 : lerp(0.25, Math.PI / 2, ouvre)
      f.g.rotation.y = lerp(-1.6, 0, entree) + (reduit ? 0 : Math.sin(t * 0.5) * 0.12) + tour * ouvre
      f.g.position.y = -0.1 * ouvre
      f.pieces.forEach(([o, a, z]) => (o.position.y = lerp(a, z, ouvre)))
      cadre.updateMatrixWorld()
      const vis = seg(p, 0.76, 0.84)
      const idx = [0, 1, 2, 3, 4]
      idx.forEach((i) => {
        const el = labels[i]
        if (!el) return
        const o = f.pieces[i][0]
        o.getWorldPosition(v)
        if (port) v.x += 1.02 * e
        else v.y += (i % 2 ? 1.05 : -1.3) * e
        v.project(cam)
        el.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`
        el.style.opacity = String(vis)
      })
    } else labels.forEach((l) => l && (l.style.opacity = '0'))

    rendu.render(scene, cam)
    if (actif && !reduit) raf = requestAnimationFrame(image)
  }
  const demande = () => {
    if (!raf && !mort) raf = requestAnimationFrame(image)
  }
  demande()
  addEventListener('resize', demande)

  return {
    progres(x: number) { cible = x; if (actif) demande() },
    regard(x: number, y: number) { px = x; py = y },
    pousser(dx: number) { elan = clamp(dx * 0.006, -0.25, 0.25); if (reduit) demande() },
    actif(a: boolean) { actif = a; if (a) demande() },
    detruire() {
      mort = true
      cancelAnimationFrame(raf)
      removeEventListener('resize', demande)
      scene.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
      pm.dispose()
      rendu.dispose()
    },
  }
}
export type Scene = Awaited<ReturnType<typeof creerScene>>
