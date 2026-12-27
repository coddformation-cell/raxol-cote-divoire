// Film d'ouverture de l'accueil, calculé image par image (rien de ce fichier n'est livré aux visiteurs).
// Voir scripts/film.mjs pour le mode d'emploi.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { bidon, filtre } from '../three/stage'
import { logoCanvas } from '../lib/logo'

export const IPS = 24
type V3 = [number, number, number]
type Plan = { duree: number; scene: THREE.Scene; fov: number; ouverture: number; expo?: number; dx?: number; dy?: number
  /** k : avancement 0 à 1, s : secondes. Rend la position, la cible et la distance de mise au point. */
  bouge: (k: number, s: number, fin: boolean) => { oeil: V3; cible: V3; net?: number } }

const mix = THREE.MathUtils.lerp
const doux = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10) }
let graine = 7
const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647 }

const metal = (c = 0xc4c9cd, r = 0.24) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r })
const peint = (c: number, r = 0.4) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.5, clearcoatRoughness: 0.25 })
const huileMat = () => new THREE.MeshPhysicalMaterial({ color: 0xc05c04, emissive: 0x6e2800, emissiveIntensity: 0.4, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, metalness: 0.15 })
const lueur = (c: number, i: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], parent?: THREE.Object3D) => {
  const x = new THREE.Mesh(g, m)
  x.position.set(...p)
  x.castShadow = x.receiveShadow = true
  parent?.add(x)
  return x
}
const ombres = (o: THREE.Object3D) => { o.traverse((x) => { if (x instanceof THREE.Mesh) x.castShadow = x.receiveShadow = true }); return o }

/** Studio noir avec grandes boîtes à lumière : ce sont elles qu'on voit glisser sur les objets. */
function studio(rendu: THREE.WebGLRenderer, chaud = 1, force = 1) {
  const s = new THREE.Scene()
  s.background = new THREE.Color(0x07080a)
  const b = (w: number, h: number, p: V3, c: number, i: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lueur(c, i * force)); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m) }
  b(9, 2.2, [0, 9, 1], 0xffffff, 13)
  b(1.3, 11, [-9, 1, 3], 0xfff1dc, 16)
  b(0.7, 11, [8.500, 1, 4], 0xcfe2ff, 10)
  b(5, 3, [4, 3, -9], 0xffa62b, 9 * chaud)
  b(5, 1.2, [-5, -2, -9], 0xff8a00, 7 * chaud)
  b(7, 5, [3, 3, 11], 0xdfe8f5, 0.9)
  b(14, 14, [0, -9, 0], 0x3a2208, 0.6 * chaud)
  const g = new THREE.PMREMGenerator(rendu)
  const t = g.fromScene(s, 0.015, 0.1, 60).texture
  g.dispose()
  return t
}
function base(env: THREE.Texture, fond = 0x0b0c0e, intens = 1) {
  const s = new THREE.Scene()
  s.background = new THREE.Color(fond)
  s.environment = env
  s.environmentIntensity = intens
  return s
}
function projecteur(s: THREE.Scene, c: number, i: number, p: V3, vise: V3 = [0, 0, 0], angle = 0.6) {
  const l = new THREE.SpotLight(c, i, 0, angle, 0.7, 1.6)
  l.position.set(...p)
  l.target.position.set(...vise)
  l.castShadow = true
  l.shadow.mapSize.set(2048, 2048)
  l.shadow.bias = -0.0004
  l.shadow.normalBias = 0.02
  l.userData.p = l.position.clone()
  s.add(l, l.target)
  return l
}
/** Points lumineux au loin : hors mise au point, ils deviennent de grands disques. */
function bokeh(s: THREE.Scene, n: number, zone: [V3, V3], tons = [0xffb84a, 0xff8a1a, 0xfff0d0, 0xbfd8ff]) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')!, d = x.createRadialGradient(64, 64, 0, 64, 64, 62)
  d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(0.8, 'rgba(255,255,255,.75)'); d.addColorStop(0.92, 'rgba(255,255,255,.9)'); d.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = d; x.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  for (let i = 0; i < n; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: tons[Math.floor(hasard() * tons.length)], opacity: 0.08 + hasard() * 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    m.position.set(...([0, 1, 2].map((a) => mix(zone[0][a], zone[1][a], hasard())) as V3))
    m.scale.setScalar(0.35 + hasard() * 0.75)
    s.add(m)
  }
}
/** Nappe d'huile : houle lente et ronds autour d'un point. */
function nappe(taille: number, n: number) {
  const g = new THREE.PlaneGeometry(taille, taille, n, n)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute
  const m = mesh(g, huileMat())
  m.castShadow = false
  const maj = (s: number, rond: (r: number) => number) => {
    const h = (x: number, z: number) => {
      const r = Math.hypot(x, z)
      return 0.05 * Math.sin(x * 0.9 + s * 0.9 + Math.sin(z * 0.7 + s * 0.4)) + 0.04 * Math.sin(z * 1.3 - s * 0.7 + x * 0.4) + 0.012 * Math.sin(x * 3.1 + z * 2.3 + s * 1.7) + rond(r)
    }
    const e = 0.012
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = h(x, z)
      p.setY(i, y)
      const a = (y - h(x + e, z)) / e, b = (y - h(x, z + e)) / e, l = Math.hypot(a, 1, b)
      nor.setXYZ(i, a / l, 1 / l, b / l)
    }
    p.needsUpdate = nor.needsUpdate = true
  }
  return { m, maj }
}
function filet(haut: number, r: number) {
  const n = 160, c = 40
  const g = new THREE.CylinderGeometry(r, r, haut, c, n, true)
  g.translate(0, haut / 2, 0)
  const p = g.attributes.position as THREE.BufferAttribute, ref = p.array.slice()
  const m = mesh(g, huileMat())
  const maj = (s: number) => {
    for (let i = 0; i < p.count; i++) {
      const x = ref[i * 3], y = ref[i * 3 + 1], z = ref[i * 3 + 2], k = y / haut
      const e = 0.62 + 0.5 * k * k + 0.05 * Math.sin(y * 7 + s * 22) + 0.04 * Math.sin(y * 3.1 + s * 13) + 1.5 * Math.exp(-y * 7)
      const a = 0.05 * Math.sin(y * 1.7 + s * 5) * (1 - k), tw = y * 1.2 + s * 2, pl = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 2 + tw)
      p.setXYZ(i, x * e * pl + a, y, z * e / pl + a * 0.5)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  return { m, maj }
}
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t }

type Outils = { rendu: THREE.WebGLRenderer; blanc: HTMLCanvasElement; noir: HTMLCanvasElement }
const plans: Record<string, (o: Outils) => Plan> = {
  // 1. Le filet d'huile tombe dans une nappe dorée
  huile: ({ rendu }) => {
    const s = base(studio(rendu, 1.3), 0x120a02)
    s.fog = new THREE.Fog(0x120a02, 6, 15)
    const n = nappe(22, 420), f = filet(6, 0.24)
    s.add(n.m, f.m)
    projecteur(s, 0xffd9a0, 260, [-4, 6, 3])
    bokeh(s, 46, [[-9, 1, -14], [9, 6, -9]])
    const bulles: THREE.Mesh[] = []
    const g = new THREE.SphereGeometry(1, 24, 16), bm = new THREE.MeshPhysicalMaterial({ color: 0xffc257, roughness: 0.02, clearcoat: 1, emissive: 0xa85500, emissiveIntensity: 0.4 })
    for (let i = 0; i < 46; i++) { const b = mesh(g, bm); b.scale.set(1, 0.55, 1).multiplyScalar(0.012 + hasard() * 0.045); b.userData = { a: hasard() * 6.28, r: 0.42 + hasard() * 2.4, v: 0.05 + hasard() * 0.18 }; s.add(b); bulles.push(b) }
    const rond = (t: number) => (r: number) => 0.075 * Math.sin(r * 9 - t * 8.5) * Math.exp(-r * 0.62) * Math.min(1, r * 3) + 0.24 * Math.exp(-r * r * 9)
    return { duree: 4.4, scene: s, fov: 32, ouverture: 0.07, expo: 1.05, bouge: (k, t, fin) => {
      if (fin) { n.maj(t, rond(t)); f.maj(t) }
      bulles.forEach((b) => { const r = b.userData.r + t * b.userData.v; b.position.set(Math.cos(b.userData.a) * r, 0.02, Math.sin(b.userData.a) * r) })
      const a = mix(0.35, -0.25, k)
      return { oeil: [Math.sin(a) * mix(6, 4.3, k), mix(1.15, 1.75, k), Math.cos(a) * mix(6, 4.3, k)], cible: [0, 0.62, 0] }
    } }
  },
  // 2. Le bidon sort de l'huile
  bidon: ({ rendu, blanc }) => {
    const env = studio(rendu, 0.9)
    const s = base(env, 0x0c0906, 1.1)
    s.fog = new THREE.Fog(0x0c0906, 9, 20)
    const n = nappe(26, 420), b = ombres(bidon(blanc).g)
    s.add(n.m, b)
    projecteur(s, 0xfff0dd, 420, [-4, 7, 6], [0, 1, 0], 0.5)
    projecteur(s, 0xffa030, 300, [5, 4, -6], [0, 1, 0], 0.6)
    bokeh(s, 40, [[-10, 1, -16], [10, 7, -10]])
    return { duree: 4.8, scene: s, fov: 30, ouverture: 0.05, bouge: (k, t, fin) => {
      const m = doux(k * 1.05 + 0.12)
      b.position.y = mix(-0.9, 1.36, m) + Math.sin(t * 1.4) * 0.03
      b.rotation.set(0.04 * Math.sin(t), mix(-0.95, -0.12, doux(k * 1.05)), mix(-0.12, 0.02, m))
      s.environmentRotation.y = mix(-0.9, 1.1, k)
      if (fin) n.maj(t, (r) => 0.1 * Math.sin(r * 5.5 - t * 7) * Math.exp(-r * 0.4) * Math.min(1, r) * (1.1 - m * 0.75) + 0.1 * Math.exp(-((r - 1.15) ** 2) * 9))
      return { oeil: [mix(1.4, -0.3, k), mix(1.0, 1.75, k), mix(7.6, 8.8, k)], cible: [0, mix(0.7, 1.4, m), 0], net: mix(7.2, 8.4, k) }
    } }
  },
  // 3. La ligne de remplissage
  ligne: ({ rendu, blanc }) => {
    const s = base(studio(rendu, 0.8), 0x101317, 0.9)
    s.fog = new THREE.Fog(0x101317, 9, 26)
    const pas = 2.9, bids: THREE.Object3D[] = []
    const modele = ombres(bidon(blanc).g)
    for (let i = 0; i < 9; i++) { const b = modele.clone(); s.add(b); bids.push(b) }
    const rouleaux: THREE.Mesh[] = []
    for (let i = 0; i < 74; i++) { const r = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.3, 24), metal(0xb7bdc2, 0.3), [-14 + i * 0.38, -0.17, 0], s); r.rotation.x = Math.PI / 2; const e = mesh(new THREE.BoxGeometry(0.05, 2.32, 0.02), metal(0x767c82, 0.5), [0, 0, 0.158], r); e.castShadow = false; rouleaux.push(r) }
    for (const z of [-1.3, 1.3]) { mesh(new THREE.BoxGeometry(30, 0.5, 0.14), peint(0xffb81c, 0.35), [0, -0.2, z], s); mesh(new THREE.CylinderGeometry(0.045, 0.045, 30, 12), metal(), [0, 1.1, z], s).rotation.z = Math.PI / 2; for (let i = -7; i < 8; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10), metal(), [i * 2, 0.55, z], s) }
    const tetes: THREE.Group[] = []
    for (const x of [-2.9, 0, 2.9]) {
      const g = new THREE.Group()
      mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 40), metal(0xd4d8db, 0.15), [0, 1.7, 0], g)
      mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 40), peint(0xffb81c), [0, 1.2, 0], g)
      mesh(new THREE.CylinderGeometry(0.2, 0.09, 0.7, 32), metal(0xe0e3e5, 0.12), [0, 0.7, 0], g)
      mesh(new THREE.CylinderGeometry(0.14, 0.14, 4, 24), metal(0x9aa1a7, 0.25), [0, 4.3, 0], g)
      g.position.set(x, 3.6, 0); s.add(g); tetes.push(g)
    }
    mesh(new THREE.BoxGeometry(30, 0.6, 0.9), metal(0x7a8087, 0.35), [0, 7.4, 0], s)
    mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.32, metalness: 0.4 }), [0, -2.4, 0], s).rotation.x = -Math.PI / 2
    for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.16, 7, 0.16), lueur(i % 3 ? 0xdfeaff : 0xffb040, 4), [-16 + i * 4, 2.6, -11 - (i % 2) * 2], s)
    projecteur(s, 0xffffff, 700, [-5, 10, 7], [0, 1, 0], 0.6); projecteur(s, 0xffa540, 380, [7, 5, -6], [0, 1, 0], 0.6)
    bokeh(s, 34, [[-16, -1, -14], [16, 6, -9]])
    return { duree: 4, scene: s, fov: 34, ouverture: 0.085, bouge: (k, t) => {
      // Avance par à-coups : un poste, une pause, un poste
      const c = t / 1.35, e = Math.floor(c) + doux((c % 1) * 1.8), v = e * pas, arret = Math.max(0, Math.sin(((c % 1) - 0.5) * 2 * Math.PI))
      bids.forEach((b, i) => b.position.set((((i * pas + v) % (9 * pas)) + 9 * pas) % (9 * pas) - 4.5 * pas + pas * 0.5 + 0.56, 1.74, 0))
      rouleaux.forEach((r) => (r.rotation.y = -v / 0.16))
      tetes.forEach((g) => (g.position.y = 3.75 - arret * 0.55))
      return { oeil: [mix(-5.4, -2.6, k), mix(3.1, 2.5, k), mix(7.2, 6.4, k)], cible: [mix(-0.4, 0.5, k), 1.65, 0], net: mix(7.7, 6.7, k) }
    } }
  },
  // 4. Le papier plissé retient les saletés, l'huile propre passe
  papier: ({ rendu }) => {
    const s = base(studio(rendu, 1.6), 0x140b03, 0.3)
    const L = 30, n = 60, sh = new THREE.Shape(), ep = 0.045
    for (let i = 0; i <= n * 2; i++) { const x = -L / 2 + (i / (n * 2)) * L, z = i % 2 ? 1.15 : 0; if (i) sh.lineTo(x, z); else sh.moveTo(x, z) }
    for (let i = n * 2; i >= 0; i--) sh.lineTo(-L / 2 + (i / (n * 2)) * L, (i % 2 ? 1.15 : 0) - ep * 3.2)
    const g = new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false })
    g.rotateX(Math.PI / 2); g.translate(0, 8, 0)
    const grain = document.createElement('canvas'); grain.width = grain.height = 256
    const x = grain.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1800; i++) { x.strokeStyle = `rgba(${hasard() > 0.5 ? '255,255,255' : '0,0,0'},.16)`; x.beginPath(); const a = hasard() * 256, b = hasard() * 256, q = hasard() * 6.28; x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 16, b + Math.sin(q) * 16); x.stroke() }
    const bt = new THREE.CanvasTexture(grain); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(0.9, 0.9)
    mesh(g, new THREE.MeshStandardMaterial({ color: 0xe9bd74, roughness: 0.85, bumpMap: bt, bumpScale: 1.6, emissive: 0xff9a20, emissiveIntensity: 0.06 }), [0, 0, 0], s)
    projecteur(s, 0xffdcaa, 300, [-8, 4, 5.5], [0, 0, 0], 0.7); projecteur(s, 0xff8a1e, 60, [8, -2, 6], [0, 0, 0], 0.7)
    const sale = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x1c1612, roughness: 0.6 }), 260)
    const or = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), huileMat(), 420)
    sale.castShadow = or.castShadow = true
    const d = (c: number) => Array.from({ length: c }, () => ({ x: (hasard() - 0.5) * 13, y: (hasard() - 0.5) * 5.4, o: hasard(), v: 0.6 + hasard() * 0.5, r: 0.018 + hasard() * hasard() * 0.075, a: hasard() * 6 }))
    const ds = d(260), dor = d(420), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler()
    const prof = (px: number) => { const u = (((px + L / 2) / (L / n)) % 1 + 1) % 1; return 1.15 * (1 - Math.abs(u * 2 - 1)) }
    s.add(sale, or)
    return { duree: 4.2, scene: s, fov: 30, ouverture: 0.07, expo: 1.1, bouge: (k, t) => {
      ds.forEach((p, i) => { const mur = prof(p.x) + p.r * 0.6, z = Math.max(mur, 4.6 - ((p.o * 6 + t * p.v * 1.5) % 9)); q.setFromEuler(eu.set(p.a + z * 2, p.a, z)); M.compose(new THREE.Vector3(p.x + (z - mur) * 0.12, p.y, z), q, new THREE.Vector3().setScalar(p.r)); sale.setMatrixAt(i, M) })
      dor.forEach((p, i) => { const z = 4.8 - ((p.o * 6.5 + t * p.v * 2) % 6.5), e = p.r * 0.8; M.compose(new THREE.Vector3(p.x, p.y + Math.sin(z + p.a) * 0.1, z), q.identity(), new THREE.Vector3(e, e, e * 2.2)); or.setMatrixAt(i, M) })
      sale.instanceMatrix.needsUpdate = or.instanceMatrix.needsUpdate = true
      return { oeil: [mix(-4.6, -2.6, k), mix(3.6, 2.9, k), mix(4.4, 3.9, k)], cible: [mix(-0.6, 0.9, k), 0.4, 0.4], net: mix(5.6, 5.0, k) }
    } }
  },
  // 5. Le filtre s'assemble
  filtre: ({ rendu, blanc }) => {
    const s = base(studio(rendu, 1.1), 0x0d0e10, 1.15)
    const f = filtre(blanc, true)
    ombres(f.g); s.add(f.g)
    f.g.rotation.z = Math.PI / 2
    projecteur(s, 0xffffff, 330, [-4, 7, 6]); projecteur(s, 0xffa030, 160, [5, 6, -5])
    mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhysicalMaterial({ color: 0x0c0d0f, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 0.1 }), [0, -1.35, 0], s).rotation.x = -Math.PI / 2
    bokeh(s, 34, [[-10, 0, -14], [10, 6, -9]])
    const loin = [2.6, 1.35, -0.1, -1.7, -2.9, -3.45], pres = [0.05, 0.45, 0, 0, -0.82, -0.97]
    return { duree: 4.4, scene: s, fov: 30, ouverture: 0.05, bouge: (k, t) => {
      f.g.children.forEach((c, i) => { const e = doux((k - 0.08 - Math.abs(i - 2.5) * 0.035) / 0.6); c.position.y = mix(loin[i] ?? 0, pres[i] ?? 0, e) })
      f.g.rotation.x = 0.55 - t * 0.12
      s.environmentRotation.y = mix(0.5, -0.8, k)
      return { oeil: [mix(-3.6, 2.2, k), mix(1.5, 0.9, k), mix(8.6, 5.6, k)], cible: [0, 0, 0] }
    } }
  },
  // 6. Le moteur tourne
  moteur: ({ rendu }) => {
    const s = base(studio(rendu, 1.5), 0x0e0b08, 1)
    const cr = new THREE.Group(); s.add(cr)
    const R = 0.62, B = 2.1, phases = [0, Math.PI, Math.PI, 0]
    const acier = metal(0xc9cdd1, 0.2), sombre = metal(0x83898f, 0.34), pistons: THREE.Group[] = [], bielles: THREE.Group[] = []
    phases.forEach((ph, i) => {
      const z = (i - 1.5) * 1.75
      const v = new THREE.Group(); v.rotation.z = -ph; v.position.z = z; cr.add(v)
      for (const dz of [-0.34, 0.34]) { const c = new THREE.Shape(); c.absarc(0, R, 0.42, 0, Math.PI); c.lineTo(-0.78, -0.25); c.absarc(0, -0.35, 0.85, Math.PI, Math.PI * 2); c.closePath(); const g = new THREE.ExtrudeGeometry(c, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 24 }); mesh(g, sombre, [0, 0, dz - 0.09], v) }
      mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.7, 40), acier, [0, R, 0], v).rotation.x = Math.PI / 2
      mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.8, 40), acier, [0, 0, z + 0.87], cr).rotation.x = Math.PI / 2
      const p = new THREE.Group(); p.position.z = z; s.add(p); pistons.push(p)
      const prof = [[0, 0.62], [0.5, 0.62], [0.74, 0.58], [0.76, 0.52], [0.76, 0.42], [0.7, 0.42], [0.7, 0.36], [0.76, 0.36], [0.76, 0.26], [0.7, 0.26], [0.7, 0.2], [0.76, 0.2], [0.76, 0.1], [0.7, 0.1], [0.7, 0.04], [0.755, 0.04], [0.74, -0.55], [0.62, -0.55], [0.62, 0.1]].map(([a, b]) => new THREE.Vector2(a, b))
      mesh(new THREE.LatheGeometry(prof, 72), acier, [0, 0, 0], p)
      mesh(new THREE.CylinderGeometry(0.19, 0.19, 1.3, 32), sombre, [0, -0.12, 0], p).rotation.x = Math.PI / 2
      const b = new THREE.Group(); b.position.z = z; s.add(b); bielles.push(b)
      const t = new THREE.Shape(); t.moveTo(-0.2, 0.3); t.lineTo(-0.11, B - 0.25); t.lineTo(0.11, B - 0.25); t.lineTo(0.2, 0.3); t.closePath()
      const tg = new THREE.ExtrudeGeometry(t, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }); tg.translate(0, 0, -0.1); mesh(tg, sombre, [0, 0, 0], b)
      for (const [y, r] of [[0, 0.42], [B, 0.29]]) mesh(new THREE.CylinderGeometry(r, r, 0.3, 40), sombre, [0, y, 0], b).rotation.x = Math.PI / 2
    })
    const g = new THREE.SphereGeometry(1, 16, 12), gm = huileMat()
    const gouttes = Array.from({ length: 170 }, () => { const m = mesh(g, gm, [0, 0, 0], s); m.userData = { o: hasard(), z: (hasard() - 0.5) * 8, a: hasard() * 3.14, v: 2 + hasard() * 3, r: 0.012 + hasard() * 0.035 }; return m })
    projecteur(s, 0xfff4e4, 480, [-5, 7, 7], [0, 1, 0], 0.6); projecteur(s, 0xff9a24, 520, [6, 1, -3], [0, 1, 0], 0.7)
    bokeh(s, 30, [[-10, -3, -14], [10, 7, -9]])
    return { duree: 4.6, scene: s, fov: 32, ouverture: 0.07, bouge: (k, t) => {
      const a = t * 6.4
      cr.rotation.z = -a;
      phases.forEach((ph, i) => { const q = a + ph, x = Math.sin(q) * R, y = Math.cos(q) * R, h = y + Math.sqrt(B * B - x * x); pistons[i].position.y = h + 0.12; bielles[i].position.x = x; bielles[i].position.y = y; bielles[i].rotation.z = Math.atan2(x, h - y) })
      gouttes.forEach((m) => { const u = m.userData, w = (u.o + t * 0.9) % 1; m.position.set(Math.cos(u.a) * u.v * w * 0.9, 0.3 + Math.sin(u.a) * u.v * w - 4 * w * w, u.z); m.scale.setScalar(u.r * (1 - w * 0.5)) })
      return { oeil: [mix(-5.6, -3.2, k), mix(2.3, 3.1, k), mix(8.6, 7.6, k)], cible: [0.2, mix(1.0, 1.4, k), mix(1.6, 0.4, k)], net: mix(7.6, 6.7, k) }
    } }
  },
  // 7. L'entrepôt
  entrepot: ({ rendu, blanc, noir }) => {
    const s = base(studio(rendu, 0.7), 0x1a1e22, 0.55)
    s.fog = new THREE.Fog(0x2a2e31, 14, 62)
    s.background = new THREE.Color(0x2a2e31)
    const carton = (cb: string, l: HTMLCanvasElement) => { const c = document.createElement('canvas'); c.width = 512; c.height = 420; const x = c.getContext('2d')!; x.fillStyle = cb; x.fillRect(0, 0, 512, 420); x.drawImage(l, 86, 130, 340, 120); x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(0, 200, 512, 3); return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.7 }) }
    const mts = [carton('#d2a46c', noir), carton('#ffb81c', noir), carton('#1d1f22', blanc)]
    const fut = document.createElement('canvas'); fut.width = 1024; fut.height = 512; { const x = fut.getContext('2d')!; x.fillStyle = '#17181a'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#ffb81c'; x.fillRect(0, 0, 1024, 90); x.fillRect(0, 422, 1024, 90); for (const cx of [256, 768]) x.drawImage(blanc, cx - 170, 196, 340, 120) }
    const futM = new THREE.MeshPhysicalMaterial({ map: tex(fut), roughness: 0.35, clearcoat: 0.5 })
    const N = 15, P = 4
    const box = mts.map((m) => { const i = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.15, 1.3), m, 700); i.count = 0; i.castShadow = i.receiveShadow = true; s.add(i); return i })
    const futs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.56, 0.56, 1.55, 40), futM, 260); futs.count = 0; futs.castShadow = futs.receiveShadow = true; s.add(futs)
    const pose = (i: THREE.InstancedMesh, x: number, y: number, z: number, r: number) => i.setMatrixAt(i.count++, new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z))
    const bleu = peint(0x23272c, 0.45), or = peint(0xffb81c, 0.4)
    for (const c of [-1, 1]) for (let j = 0; j < N; j++) {
      const z = -j * P
      for (const dx of [2.9, 4.7]) mesh(new THREE.BoxGeometry(0.16, 10.5, 0.16), bleu, [c * dx, 5.25, z + P / 2], s)
      for (let e = 0; e < 5; e++) {
        const y = e * 2.1
        if (e) for (const dx of [2.9, 4.7]) mesh(new THREE.BoxGeometry(0.12, 0.2, P), or, [c * dx, y, z], s)
        if (e === 0 || (e === 2 && j % 3 === 0)) for (const dz of [-1.2, 0, 1.2]) pose(futs, c * 3.75, y + 0.9, z + dz, hasard() * 0.4 + (c > 0 ? 3.14 : 0))
        else { const q = Math.floor(hasard() * 3); for (const dz of [-0.85, 0.85]) { pose(box[q], c * 3.7, y + 0.7, z + dz, c * Math.PI / 2 + (hasard() - 0.5) * 0.08); if (hasard() > 0.65) pose(box[q], c * 3.7, y + 1.72 - 0.0, z + dz, c * Math.PI / 2 + (hasard() - 0.5) * 0.12) } }
      }
    }
    mesh(new THREE.PlaneGeometry(40, 90), new THREE.MeshPhysicalMaterial({ color: 0x5b5f62, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }), [0, 0, -30], s).rotation.x = -Math.PI / 2
    for (const x of [-2.25, 2.25]) mesh(new THREE.BoxGeometry(0.12, 0.01, 90), new THREE.MeshStandardMaterial({ color: 0xffb81c, roughness: 0.5 }), [x, 0.006, -30], s)
    for (let j = 0; j < 15; j++) { mesh(new THREE.BoxGeometry(0.5, 0.08, 2.4), lueur(0xfff3df, 9), [0, 11.4, 2 - j * 4.2], s); if (j % 3 === 0) { const l = new THREE.PointLight(0xffedd2, 85, 24, 1.7); l.position.set(0, 10, 2 - j * 4.2); s.add(l) } }
    // Chariot élévateur au bout de l'allée
    const ch = new THREE.Group(); s.add(ch)
    mesh(new THREE.BoxGeometry(1.25, 0.75, 1.9), or, [0, 0.72, 0], ch); mesh(new THREE.BoxGeometry(1.15, 0.6, 0.6), bleu, [0, 1.15, -0.65], ch); mesh(new THREE.BoxGeometry(1.2, 0.08, 1.3), bleu, [0, 2.25, -0.1], ch)
    for (const x of [-0.55, 0.55]) { for (const z of [-0.7, 0.5]) mesh(new THREE.BoxGeometry(0.07, 1.3, 0.07), bleu, [x, 1.6, z], ch); mesh(new THREE.BoxGeometry(0.12, 3.6, 0.14), bleu, [x * 0.75, 1.9, 1.1], ch); mesh(new THREE.BoxGeometry(0.14, 0.05, 1.2), metal(), [x * 0.6, 0.62, 1.75], ch); for (const z of [-0.65, 0.65]) mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 28), peint(0x111214, 0.8), [x * 1.05, 0.33, z], ch).rotation.z = Math.PI / 2 }
    for (const dx of [-0.42, 0.42]) for (const dz of [0, 0.85]) mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.1, 36), futM, [dx, 1.22, 1.6 + dz], ch)
    for (const x of [-0.4, 0.4]) mesh(new THREE.SphereGeometry(0.07, 12, 12), lueur(0xfff6e0, 60), [x, 1.0, 0.98], ch)
    projecteur(s, 0xffe2b8, 700, [-1.5, 11, 6], [0, 1, -10], 0.75)
    return { duree: 4.4, scene: s, fov: 46, ouverture: 0.03, dx: 0.12, bouge: (k, t) => {
      ch.position.set(0.55, 0, -21 + t * 2.1); ch.rotation.y = -0.05
      return { oeil: [mix(-1.3, -0.5, k), mix(1.3, 2.5, k), mix(5.5, 0.5, k)], cible: [0.25, mix(2.6, 2.3, k), -14], net: mix(16, 11, k) }
    } }
  },
  // 8. La famille RAXOL devant l'enseigne
  famille: ({ rendu, blanc, noir }) => {
    const s = base(studio(rendu, 1.1), 0xf0a510, 0.42)
    const ond = new THREE.Shape(), L = 34, n = 110
    for (let i = 0; i <= n * 4; i++) { const u = i / 4, f = u % 1, h = f < 0.3 ? 0 : f < 0.45 ? (f - 0.3) / 0.15 : f < 0.8 ? 1 : 1 - (f - 0.8) / 0.2; const x = -L / 2 + (i / (n * 4)) * L; if (i) ond.lineTo(x, h * 0.16); else ond.moveTo(x, 0) }
    ond.lineTo(L / 2, -0.2); ond.lineTo(-L / 2, -0.2); ond.closePath()
    const mur = new THREE.ExtrudeGeometry(ond, { depth: 26, bevelEnabled: false }); mur.rotateX(Math.PI / 2); mur.translate(0, 22, -4)
    mesh(mur, new THREE.MeshPhysicalMaterial({ color: 0xf39a00, roughness: 0.5, clearcoat: 0.2 }), [0, 0, 0], s)
    // Enseigne en relief : le logo empilé en couches fines
    const lt = tex(noir), eg = new THREE.PlaneGeometry(8.4, 2.957)
    for (let i = 0; i < 26; i++) { const m = mesh(eg, new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.5, color: i === 25 ? 0xffffff : 0x3a3a3a, roughness: 0.35, side: THREE.DoubleSide }), [0.6, 5.75, -3.72 + i * 0.014], s); m.castShadow = i % 5 === 0 || i === 25; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: 0.5 }) }
    mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshPhysicalMaterial({ color: 0xc07400, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }), [0, 0, 6], s).rotation.x = -Math.PI / 2
    const b1 = ombres(bidon(blanc).g); b1.position.set(0.5, 1.62, 0); b1.rotation.y = -0.3; s.add(b1)
    const b2 = ombres(bidon(blanc).g); b2.position.set(-1.9, 1.0, 0.9); b2.rotation.y = 0.28; b2.scale.setScalar(0.62); s.add(b2)
    const f = filtre(blanc, false); ombres(f.g); f.g.children.slice(1, 4).forEach((c) => (c.visible = false)); f.g.children[4].position.y = -0.82; f.g.children[5].position.y = -0.97; f.g.position.set(2.75, 1.03, 0.9); f.g.rotation.y = -0.45; s.add(f.g)
    const fc = document.createElement('canvas'); fc.width = 2048; fc.height = 1024; { const x = fc.getContext('2d')!; x.fillStyle = '#17181a'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#ffb81c'; x.fillRect(0, 120, 2048, 40); x.fillRect(0, 860, 2048, 40); for (const cx of [512, 1536]) x.drawImage(blanc, cx - 330, 390, 660, 232) }
    const pr = [[0, 3.1], [1.0, 3.1], [1.02, 3.18], [1.08, 3.18], [1.1, 3.1], [1.05, 3.04], [1.05, 2.12], [1.12, 2.06], [1.05, 2.0], [1.05, 1.12], [1.12, 1.06], [1.05, 1.0], [1.05, 0.08], [1.1, 0]].map(([a, b]) => new THREE.Vector2(a, b))
    const ff = new THREE.LatheGeometry(pr, 80); { const u = ff.attributes.uv as THREE.BufferAttribute, p = ff.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), p.getY(i) / 3.18) }
    const ft = mesh(ff, new THREE.MeshPhysicalMaterial({ map: tex(fc), roughness: 0.32, clearcoat: 0.7, side: THREE.DoubleSide }), [3.7, 0, -1.5], s); ft.rotation.y = 1.2
    const sl = projecteur(s, 0xfff2dc, 1150, [-8, 10, 9], [0, 2, -1], 0.6); void sl
    return { duree: 4.8, scene: s, fov: 34, ouverture: 0.045, expo: 0.95, dx: 0.13, bouge: (k) => {
      s.environmentRotation.y = mix(-0.5, 0.7, k)
      return { oeil: [mix(-4.6, 0.6, doux(k * 0.5 + 0.25) * 1.0), mix(1.2, 2.3, k), mix(9.8, 13.4, k)], cible: [mix(0.4, 0.7, k), mix(2.7, 3.45, k), 0], net: mix(10.4, 13.2, k) }
    } }
  },
}
export const ORDRE = Object.keys(plans)

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
export async function filmer({ L = 1920, H = 1080, n = 20, noms = ORDRE, seules, dossier = 'large' }: { L?: number; H?: number; n?: number; noms?: string[]; seules?: number[]; dossier?: string }) {
  await document.fonts.load("italic 800 40px 'Saira Variable'"); await document.fonts.load("600 40px 'Saira Variable'")
  const toile = document.createElement('canvas'); toile.width = L; toile.height = H
  const rendu = new THREE.WebGLRenderer({ canvas: toile, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  rendu.setSize(L, H, false); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.autoClear = true
  const cible = (l: number, h: number, d = false) => new THREE.WebGLRenderTarget(l, h, { type: THREE.HalfFloatType, depthBuffer: d })
  const vue = cible(L, H, true), somme = new THREE.WebGLRenderTarget(L, H, { type: THREE.FloatType, depthBuffer: false })
  const petit = [0, 1].map(() => cible(L >> 2, H >> 2))
  const ajout = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: vue.texture }, w: { value: 1 / n } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D t;uniform float w;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(40.))*w,1.);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }))
  const flou = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, s: { value: 0 } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D t;uniform vec2 d;uniform float s;varying vec2 u;void main(){vec3 c=vec3(0.);float a=0.;for(int i=-14;i<=14;i++){float f=float(i),g=exp(-f*f/70.);vec3 x=texture2D(t,u+d*f).rgb;c+=max(x-s,vec3(0.))*g;a+=g;}gl_FragColor=vec4(c/a,1.);}', depthTest: false }))
  const sortie = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: somme.texture }, b: { value: petit[1].texture }, e: { value: 1 }, g: { value: 0 }, r: { value: L / H } }, vertexShader: VERT, fragmentShader: `uniform sampler2D t,b;uniform float e,g,r;varying vec2 u;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23))+g)*43758.55);}
    void main(){vec3 c=(texture2D(t,u).rgb+texture2D(b,u).rgb*.2)*e*.62;vec2 q=(u-.5)*vec2(min(r,1.4),1.);c*=1.-.55*dot(q,q);c=aces(c);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(h(u*900.)-.5)*.022;gl_FragColor=vec4(c,1.);}`, depthTest: false }))
  const o: Outils = { rendu, blanc: await logoCanvas('ffffff'), noir: await logoCanvas('17181a') }
  const etat = ((window as unknown as { film: unknown }).film = { fait: 0, total: 0, plan: '', ms: 0, fini: false, erreur: '' })
  const envois: Promise<unknown>[] = []
  try {
    for (const nom of noms) {
      graine = 7 + ORDRE.indexOf(nom) * 131
      const p = plans[nom](o), nb = Math.round(p.duree * IPS), cam = new THREE.PerspectiveCamera(p.fov, L / H, 0.1, 120)
      if (L < H) cam.fov = 2 * Math.atan(Math.tan((p.fov * Math.PI) / 360) * 1.75) * 57.2958
      const lampes: THREE.SpotLight[] = []; p.scene.traverse((x) => { if (x instanceof THREE.SpotLight) lampes.push(x) })
      const dx = L < H ? 0 : (p.dx ?? 0.15) * L, dy = (L < H ? 0.02 : p.dy ?? 0) * H
      const D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), foyer = new THREE.Vector3()
      for (const f of seules ?? Array.from({ length: nb }, (_, i) => i)) {
        const t0 = performance.now()
        etat.plan = nom; etat.total = nb
        rendu.setRenderTarget(somme); rendu.setClearColor(0, 1); rendu.clear()
        for (let i = 0; i < n; i++) {
          const s = (f + (i / n) * 0.5) / IPS, v = p.bouge(s / p.duree, s, i === 0)
          cam.position.set(...v.oeil); cam.up.set(0, 1, 0); cam.lookAt(...v.cible); cam.updateMatrixWorld()
          D.set(...v.cible).sub(cam.position); const net = v.net ?? D.length(); D.normalize()
          foyer.copy(cam.position).addScaledVector(D, net)
          X.setFromMatrixColumn(cam.matrixWorld, 0); Y.setFromMatrixColumn(cam.matrixWorld, 1)
          const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n)
          cam.position.addScaledVector(X, Math.cos(a) * r * p.ouverture).addScaledVector(Y, Math.sin(a) * r * p.ouverture); cam.lookAt(foyer)
          const hx = ((i * 0.7548776662) % 1) - 0.5, hy = ((i * 0.5698402910) % 1) - 0.5
          cam.setViewOffset(L, H, -dx + hx, dy + hy, L, H)
          lampes.forEach((l, j) => l.position.copy(l.userData.p).add(foyer.clone().set(Math.cos(a + j), Math.sin(a * 1.7), Math.sin(a + j)).multiplyScalar(r * 0.55)))
          rendu.setRenderTarget(vue); rendu.render(p.scene, cam)
          rendu.setRenderTarget(somme); rendu.autoClear = false; ajout.render(rendu); rendu.autoClear = true
        }
        const u = (flou.material as THREE.ShaderMaterial).uniforms
        rendu.setRenderTarget(petit[0]); u.t.value = somme.texture; u.d.value.set(2.2 / (L >> 2), 0); u.s.value = 1.6; flou.render(rendu)
        rendu.setRenderTarget(petit[1]); u.t.value = petit[0].texture; u.d.value.set(0, 2.2 / (H >> 2)); u.s.value = 0; flou.render(rendu)
        const w = (sortie.material as THREE.ShaderMaterial).uniforms
        w.e.value = p.expo ?? 1; w.g.value = f * 1.37; rendu.setRenderTarget(null); sortie.render(rendu)
        const b = await new Promise<Blob>((ok) => toile.toBlob((x) => ok(x!), 'image/jpeg', 0.95))
        envois.push(fetch(`http://127.0.0.1:5199/film/${dossier}/${nom}-${String(f).padStart(3, '0')}.jpg`, { method: 'POST', body: await b.arrayBuffer() }))
        if (envois.length > 6) await envois.shift()
        etat.fait = f + 1; etat.ms = performance.now() - t0
      }
      p.scene.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose() })
    }
    await Promise.all(envois)
  } catch (e) { etat.erreur = String(e) }
  etat.fini = true
  rendu.dispose(); rendu.forceContextLoss()
}
