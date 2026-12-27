// Film d'ouverture de l'accueil, calculé image par image (rien de ce fichier n'est livré aux visiteurs).
// Voir scripts/film.mjs pour le mode d'emploi.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { bidon, filtre } from '../three/stage'
import { ciel } from './ciels'

// Lumière : l'éclairage diffus vient d'une lampe déplacée à chaque échantillon sur la voûte du décor réel,
// avec ombre portée. Moyennées, ces ombres donnent la vraie douceur d'une pièce (coins sombres, contacts).
const C = THREE.ShaderChunk as unknown as Record<string, string>
if (!C.film) {
  C.film = '1'
  C.lights_fragment_maps = C.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', 'irradiance += getIBLIrradiance( geometryNormal ) * 0.22;')
  const i = C.lights_fragment_begin.indexOf('i < NUM_DIR_LIGHTS'), j = C.lights_fragment_begin.indexOf('RE_Direct(', i), k = C.lights_fragment_begin.indexOf(';', j) + 1
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, j) + `{ vec3 garde = reflectedLight.directSpecular;
    #ifdef USE_CLEARCOAT
    vec3 gardeV = clearcoatSpecularDirect;
    #endif
    ` + C.lights_fragment_begin.slice(j, k) + ` reflectedLight.directSpecular = garde;
    #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect = gardeV;
    #endif
    }` + C.lights_fragment_begin.slice(k)
}

export const IPS = 24
type V3 = [number, number, number]
type Plan = { duree: number; dome: number; tenue?: number; vers?: V3;  scene: THREE.Scene; fov: number; ouverture: number; expo?: number; dx?: number; dy?: number
  /** k : avancement 0 à 1, s : secondes. Rend la position, la cible et la distance de mise au point. */
  bouge: (k: number, s: number, fin: boolean) => { oeil: V3; cible: V3; net?: number } }

const mix = THREE.MathUtils.lerp
const doux = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10) }
let graine = 7
const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647 }

const metal = (c = 0xc4c9cd, r = 0.24) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r })
/** Huile neuve : translucide, elle dore ce qu'on voit à travers. */
const huileMat = (ep = 0.5, dist = 0.32, lueurH = 0.16) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: ep, ior: 1.47, attenuationColor: 0xe07a00, attenuationDistance: dist, roughness: 0.03, emissive: 0xd07400, emissiveIntensity: lueurH, side: THREE.FrontSide })
const lueur = (c: number, i: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], parent?: THREE.Object3D) => {
  const x = new THREE.Mesh(g, m)
  x.position.set(...p)
  x.castShadow = x.receiveShadow = true
  parent?.add(x)
  return x
}
const ombres = (o: THREE.Object3D) => { o.traverse((x) => { if (x instanceof THREE.Mesh) x.castShadow = x.receiveShadow = true }); return o }

type Ciel = { env: THREE.Texture; petit: Float32Array }
const PL = 32, PH = 16
async function charger(rendu: THREE.WebGLRenderer, nom: string): Promise<Ciel> {
  const t = await ciel(nom), { width: w, height: h, data } = t.image as { width: number; height: number; data: Float32Array }
  const petit = new Float32Array(PL * PH * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) petit[(Math.floor((y / h) * PH) * PL + Math.floor((x / w) * PL)) * 3 + c] += Math.min(60, data[(y * w + x) * 4 + c]) / ((w / PL) * (h / PH))
  const g = new THREE.PMREMGenerator(rendu), env = g.fromEquirectangular(t).texture
  g.dispose()
  return { env, petit }
}
const couleurCiel = (c: Ciel, d: THREE.Vector3, ry: number) => {
  const a = Math.cos(ry), b = Math.sin(ry), x = d.x * a - d.z * b, z = d.x * b + d.z * a
  const u = Math.atan2(z, x) / (2 * Math.PI) + 0.5, v = Math.asin(d.y) / Math.PI + 0.5
  const k = (Math.min(PH - 1, Math.floor(v * PH)) * PL + (Math.floor(u * PL) % PL)) * 3
  return [0, 1, 2].map((i) => Math.min(9, c.petit[k + i])) as V3
}
function base(c: Ciel, ry: number, intens = 1, flou = 0.32, fond = 1) {
  const s = new THREE.Scene()
  s.background = s.environment = c.env
  s.backgroundBlurriness = flou
  s.backgroundIntensity = fond
  s.environmentIntensity = intens
  s.environmentRotation.y = s.backgroundRotation.y = ry
  s.userData.ciel = c
  return s
}
/** Bruit doux multi-échelles : traces, usure, grain. */
function bruit(rep: number, min = 90, max = 200, oct = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const x = c.getContext('2d')!
  x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 1024)
  for (let o = 0; o < oct; o++) {
    const n = 4 << o, p = document.createElement('canvas'); p.width = p.height = n
    const g = p.getContext('2d')!, d = g.createImageData(n, n)
    for (let i = 0; i < n * n; i++) { const v = min + hasard() * (max - min); d.data.set([v, v, v, 255], i * 4) }
    g.putImageData(d, 0, 0)
    x.globalAlpha = o ? 0.42 : 1; x.imageSmoothingQuality = 'high'
    x.drawImage(p, 0, 0, 1024, 1024)
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 16
  return t
}
/** Plastique légèrement grainé et manipulé, au lieu d'une surface parfaite. */
function patine(o: THREE.Object3D, rug: THREE.Texture, grain: THREE.Texture) {
  o.traverse((x) => {
    if (!(x instanceof THREE.Mesh)) return
    x.castShadow = x.receiveShadow = true
    const m = x.material as THREE.MeshPhysicalMaterial
    if (!m.isMeshPhysicalMaterial || m.map) return
    m.roughnessMap = rug; m.roughness = 0.85; m.clearcoat = 0.12; m.bumpMap = grain; m.bumpScale = 0.6
    if (m.color.r > 0.5) { m.color.set(0xffb000); m.roughness = 0.75 }
  })
  return o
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
/** Nappe d'huile : houle lente et ronds autour d'un point. */
function nappe(taille: number, n: number) {
  const g = new THREE.PlaneGeometry(taille, taille, n, n)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute
  const m = mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x2e1a05, emissive: 0xb87410, emissiveIntensity: 0.13, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.47 }))
  m.castShadow = false
  const maj = (s: number, rond: (r: number) => number) => {
    const h = (x: number, z: number) => {
      const r = Math.hypot(x, z)
      return 0.010 * Math.sin(x * 0.9 + s * 0.9 + Math.sin(z * 0.7 + s * 0.4)) + 0.008 * Math.sin(z * 1.3 - s * 0.7 + x * 0.4) + rond(r)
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
function filet(haut: number, r: number, calme = 1) {
  const n = 160, c = 40
  const g = new THREE.CylinderGeometry(r, r, haut, c, n, true)
  g.translate(0, haut / 2, 0)
  const p = g.attributes.position as THREE.BufferAttribute, ref = p.array.slice()
  const m = mesh(g, huileMat(r * 1.6, r * 4.5))
  m.castShadow = false
  const maj = (s: number) => {
    for (let i = 0; i < p.count; i++) {
      const x = ref[i * 3], y = ref[i * 3 + 1], z = ref[i * 3 + 2], k = y / haut
      const e = 0.6 + 0.6 * k * k + calme * (0.022 * Math.sin(y * 5 + s * 15) + 0.03 * Math.sin(y * 2.1 + s * 9)) + 1.6 * Math.exp(-y * 9)
      const a = calme * 0.035 * Math.sin(y * 1.3 + s * 3) * (1 - k), tw = y * 1.2 + s * 2, pl = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 2 + tw)
      p.setXYZ(i, x * e * pl + a, y, z * e / pl + a * 0.5)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
  return { m, maj }
}
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t }

type Outils = { blanc: HTMLCanvasElement; noir: HTMLCanvasElement; studio: Ciel; atelier: Ciel; depot: Ciel; ville: Ciel }
const texFut = (blanc: HTMLCanvasElement) => {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024
  const x = c.getContext('2d')!
  x.fillStyle = '#17181a'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#f0a200'; x.fillRect(0, 90, 2048, 46); x.fillRect(0, 880, 2048, 46)
  for (const cx of [512, 1536]) { x.drawImage(blanc, cx - 400, 330, 800, 282); x.fillStyle = '#d8d8d4'; x.font = "600 40px 'Saira Variable', sans-serif"; x.textAlign = 'center'; x.fillText('Huile moteur   208 L', cx, 690) }
  x.globalAlpha = 0.16; for (let i = 0; i < 260; i++) { x.strokeStyle = hasard() > 0.4 ? '#9a9a96' : '#000'; x.lineWidth = 1 + hasard() * 2; const a = hasard() * 2048, b = hasard() * 1024; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (hasard() - 0.5) * 90, b + (hasard() - 0.5) * 16); x.stroke() }
  return tex(c)
}
const profilFut = (h = 3.1) => [[0, h], [1.0, h], [1.02, h + 0.08], [1.08, h + 0.08], [1.1, h], [1.05, h - 0.06], [1.05, h * 0.68], [1.11, h * 0.66], [1.05, h * 0.64], [1.05, h * 0.36], [1.11, h * 0.34], [1.05, h * 0.32], [1.05, 0.08], [1.1, 0]].reverse().map(([a, b]) => new THREE.Vector2(a, b))
function fut(t: THREE.Texture, rug: THREE.Texture) {
  const g = new THREE.LatheGeometry(profilFut(), 96), u = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), p.getY(i) / 3.18)
  return mesh(g, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.75, roughnessMap: rug, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide }))
}
function filtreFerme(blanc: HTMLCanvasElement) {
  const f = filtre(blanc, false); ombres(f.g)
  f.g.children.slice(1, 4).forEach((c) => (c.visible = false)); f.g.children[4].position.y = -0.82; f.g.children[5].position.y = -0.97
  return f.g
}
const plans: Record<string, (o: Outils) => Plan> = {
  // 1. La façade et l'enseigne, en plein jour
  enseigne: ({ noir, ville }) => {
    const s = base(ville, 2.2, 1.15)
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024
    { const x = cv.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#2f6fb0'); g.addColorStop(0.6, '#7fb0d8'); g.addColorStop(1, '#cfe0ea'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024)
      for (let i = 0; i < 420; i++) { const a = hasard() * 1024, b = 380 + hasard() * hasard() * 520 * (hasard() > 0.5 ? 1 : -0.5), q = 20 + hasard() * 90, h = x.createRadialGradient(a, b, 0, a, b, q); h.addColorStop(0, 'rgba(255,255,255,.10)'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill() } }
    s.background = tex(cv); s.backgroundBlurriness = 0; s.backgroundIntensity = 1.1
    const ond = new THREE.Shape(), L = 44, n = 150
    for (let i = 0; i <= n * 4; i++) { const u = i / 4, f = u % 1, h = f < 0.3 ? 0 : f < 0.45 ? (f - 0.3) / 0.15 : f < 0.8 ? 1 : 1 - (f - 0.8) / 0.2, x = -L / 2 + (i / (n * 4)) * L; if (i) ond.lineTo(x, h * 0.11); else ond.moveTo(x, 0) }
    ond.lineTo(L / 2, -0.2); ond.lineTo(-L / 2, -0.2); ond.closePath()
    const g = new THREE.ExtrudeGeometry(ond, { depth: 24, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 4.2, 0)
    const rug = bruit(0.12, 60, 230)
    mesh(g, new THREE.MeshStandardMaterial({ color: 0xb4b8b6, metalness: 0.2, roughness: 0.75, roughnessMap: rug, map: bruit(0.1, 205, 255, 6) }), [0, 0, 0], s)
    for (const [y, h, z] of [[4.35, 0.34, 0.25], [4.55, 0.1, 0.32]]) mesh(new THREE.BoxGeometry(L, h, 0.7), new THREE.MeshStandardMaterial({ color: 0x25282b, roughness: 0.5, metalness: 0.4 }), [0, y, z - 0.1], s)
    const lt = tex(noir), eg = new THREE.PlaneGeometry(10.4, 3.66)
    for (let i = 0; i < 30; i++) { const m = mesh(eg, new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.5, color: i === 29 ? 0xffffff : 0x8d8d8a, roughness: 0.38, side: THREE.DoubleSide }), [0, 1.35, 0.34 + i * 0.011], s); m.castShadow = i % 6 === 0 || i === 29; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: 0.5 }) }
    // Palmes floues au premier plan
    const palmes: THREE.Group[] = [], fm = new THREE.MeshStandardMaterial({ color: 0x3d6b2a, roughness: 0.55, side: THREE.DoubleSide })
    for (let k = 0; k < 5; k++) {
      const p = new THREE.Group()
      for (let i = 0; i < 46; i++) for (const c of [-1, 1]) { const q = i / 46, lg = 1.15 * Math.sin(0.35 + q * 2.6), f = mesh(new THREE.ConeGeometry(0.045, lg, 4), fm, [q * 3.6, -q * q * 1.5, 0], p); f.geometry.translate(0, lg / 2, 0); f.scale.z = 0.15; f.rotation.set(0, 0, c > 0 ? -0.7 - q * 0.5 : Math.PI + 0.7 + q * 0.2) }
      p.position.set(-0.75 + (k % 2) * 0.12, 1.35 - k * 0.05, 9.9 + k * 0.06); p.rotation.set(k * 0.4, 0.3, 2.75 + k * 0.32); p.scale.setScalar(0.42); s.add(p); palmes.push(p)
    }
    projecteur(s, 0xffe9c8, 9000, [-24, 26, 34], [0, 0, 0], 0.5)
    return { duree: 4.2, dome: 12, vers: [0, 1, 0], scene: s, fov: 30, ouverture: 0.05, expo: 0.62, bouge: (k, t) => {
      palmes.forEach((p, i) => (p.rotation.z = 2.75 + i * 0.32 + 0.035 * Math.sin(t * 1.6 + i)))
      return { oeil: [mix(-7.5, -5.2, k), mix(-2.6, -2.2, k), mix(15, 14, k)], cible: [mix(-0.3, 0.1, k), 1.2, 0.4] }
    } }
  },
  // 2. L'huile coule dans un bac en acier
  huile: ({ studio }) => {
    const s = base(studio, 0.5, 0.8, 0.35, 0.06)
    const n = nappe(22, 420), f = filet(7, 0.17)
    s.add(n.m, f.m)
    projecteur(s, 0xffe2b0, 620, [-4, 5, -7]); projecteur(s, 0xffd9a0, 380, [5, 4, -6]); projecteur(s, 0xffffff, 90, [4, 6, 5])
    const bulles: THREE.Mesh[] = [], g = new THREE.SphereGeometry(1, 20, 14), bm = new THREE.MeshPhysicalMaterial({ color: 0xffe2a8, roughness: 0.02, transparent: true, opacity: 0.35, clearcoat: 1 })
    for (let i = 0; i < 60; i++) { const b = mesh(g, bm); b.castShadow = false; b.scale.set(1, 0.6, 1).multiplyScalar(0.006 + hasard() * hasard() * 0.03); b.userData = { a: hasard() * 6.28, r: 0.24 + hasard() * hasard() * 1.6, v: 0.03 + hasard() * 0.09 }; s.add(b); bulles.push(b) }
    const rond = (t: number) => (r: number) => 0.02 * Math.sin(r * 13 - t * 9) * Math.exp(-r * 1.5) * Math.min(1, r * 4) + 0.12 * Math.exp(-r * r * 26)
    return { duree: 4.2, dome: 5, scene: s, fov: 28, ouverture: 0.06, bouge: (k, t, fin) => {
      if (fin) { n.maj(t, rond(t)); f.maj(t) }
      bulles.forEach((b) => { const r = b.userData.r + t * b.userData.v; b.position.set(Math.cos(b.userData.a) * r, 0.012, Math.sin(b.userData.a) * r) })
      const a = mix(0.3, -0.1, k)
      return { oeil: [Math.sin(a) * 4.4, mix(1.25, 1.7, k), Math.cos(a) * mix(4.8, 4.0, k)], cible: [0, 0.5, 0] }
    } }
  },
  // 3. Remplissage : bidon ouvert, huile, bouchon
  ligne: ({ blanc, atelier }) => {
    const s = base(atelier, 1.2, 0.95, 0.09, 0.8)
    const rug = bruit(0.5, 80, 220), grain = bruit(3, 100, 160, 8)
    const pas = 2.9, bids: THREE.Object3D[] = [], modele = patine(bidon(blanc).g, rug, grain)
    for (let i = 0; i < 9; i++) { const b = modele.clone(); s.add(b); bids.push(b) }
    const inox = new THREE.MeshStandardMaterial({ color: 0xc6cacd, metalness: 1, roughness: 0.5, roughnessMap: rug }), gris = new THREE.MeshStandardMaterial({ color: 0x8e9499, metalness: 1, roughness: 0.65, roughnessMap: rug }), jaune = new THREE.MeshPhysicalMaterial({ color: 0xe89a00, roughness: 0.7, roughnessMap: rug, clearcoat: 0.2 })
    const rouleaux: THREE.Mesh[] = []
    for (let i = 0; i < 74; i++) { const c = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.3, 24), inox, [-14 + i * 0.38, -0.17, 0], s); c.rotation.x = Math.PI / 2; rouleaux.push(c) }
    for (const z of [-1.3, 1.3]) { mesh(new THREE.BoxGeometry(30, 0.5, 0.14), z > 0 ? jaune : gris, [0, -0.2, z], s); for (let i = -20; i < 21; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 6), inox, [i * 0.76, -0.2, z + 0.09], s).rotation.x = Math.PI / 2 }
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 30, 12), inox, [0, 0.75, -1.15], s).rotation.z = Math.PI / 2
    const tetes: THREE.Group[] = [], filets: ReturnType<typeof filet>[] = []
    for (const x of [-2.9, 0, 2.9]) {
      const g = new THREE.Group()
      mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.2, 48), inox, [0, 1.6, 0], g); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 48), gris, [0, 1.02, 0], g); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 6), gris, [0, 2.2, 0], g)
      mesh(new THREE.CylinderGeometry(0.15, 0.085, 0.9, 32), inox, [0, 0.55, 0], g); mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 24), gris, [0, 4.1, 0], g)
      const tuy = new THREE.CatmullRomCurve3([[0.3, 1.8, 0], [0.8, 2.0, -0.2], [1.0, 3.2, -0.5], [0.7, 5, -0.8]].map((v) => new THREE.Vector3(...(v as V3)))); mesh(new THREE.TubeGeometry(tuy, 40, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.5 }), [0, 0, 0], g)
      const f = filet(1.1, 0.085, 0.3); f.m.position.set(x, 2.95, 0); s.add(f.m); filets.push(f)
      g.position.set(x, 3.6, 0); s.add(g); tetes.push(g)
    }
    mesh(new THREE.BoxGeometry(30, 0.5, 0.8), gris, [0, 7.0, -0.2], s)
    mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0x6f746f, roughness: 0.6, roughnessMap: rug }), [0, -2.4, 0], s).rotation.x = -Math.PI / 2
    projecteur(s, 0xfff6e8, 420, [-5, 10, 7], [0, 1, 0], 0.6)
    return { duree: 4.2, dome: 9, vers: [0, 1.5, 0], scene: s, fov: 30, ouverture: 0.075, bouge: (k, t) => {
      const c = t / 2.1, e = Math.floor(c) + doux((c % 1) * 2.4 - 1.4), v = e * pas, coule = doux((c % 1) * 6 - 0.5) * (1 - doux((c % 1) * 6 - 2.9))
      bids.forEach((b, i) => { const x = (((i * pas + v) % (9 * pas)) + 9 * pas) % (9 * pas) - 4.5 * pas + pas * 0.5; b.position.set(x + 0.56, 1.74, 0); b.children[b.children.length - 1].visible = x > 3.2 })
      rouleaux.forEach((r) => (r.rotation.y = -v / 0.16))
      tetes.forEach((g) => (g.position.y = 4.0 - coule * 0.12))
      filets.forEach((f) => { f.m.visible = coule > 0.05; f.m.scale.set(coule, 1, coule); f.maj(t) })
      return { oeil: [mix(-4.0, -2.8, k), mix(4.0, 3.7, k), mix(7.6, 7.0, k)], cible: [mix(0.1, 0.4, k), 2.25, 0], net: mix(8.2, 7.5, k) }
    } }
  },
  // 4. Les cartouches de papier plissé, en gros plan
  papier: ({ studio }) => {
    const s = base(studio, 2.4, 1.0, 0.35, 0.45)
    const papier = new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.95, bumpMap: bruit(1.4, 60, 200, 8), bumpScale: 0.8 }), zinc = new THREE.MeshStandardMaterial({ color: 0xc2c6c9, metalness: 1, roughness: 0.55, roughnessMap: bruit(0.6, 70, 210) }), joint = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.7 })
    const cartouche = (R: number, h: number, n: number) => {
      const g = new THREE.Group(), e = new THREE.Shape()
      for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? R : R * 0.72; if (i) e.lineTo(Math.cos(a) * q, Math.sin(a) * q); else e.moveTo(Math.cos(a) * q, Math.sin(a) * q) }
      const t = new THREE.Path(); t.absarc(0, 0, R * 0.6, 0, Math.PI * 2, true); e.holes.push(t)
      const pg = new THREE.ExtrudeGeometry(e, { depth: h, steps: 40, bevelEnabled: false }); pg.rotateX(-Math.PI / 2)
      { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.012 * Math.sin(y * 3 + Math.atan2(z, x) * 9); p.setX(i, x - z * q); p.setZ(i, z + x * q) } pg.computeVertexNormals() }
      mesh(pg, papier, [0, 0, 0], g)
      const pr = [[0.58, 0], [1.03, 0], [1.05, 0.02], [1.05, 0.13], [1.03, 0.15], [0.98, 0.15], [0.96, 0.1], [0.66, 0.1], [0.62, 0.14], [0.58, 0.14]].map(([a, b]) => new THREE.Vector2(a * R, b))
      const l = new THREE.LatheGeometry(pr, 96); zinc.side = THREE.DoubleSide
      mesh(l, zinc, [0, h - 0.04, 0], g); const bas = mesh(l, zinc, [0, 0.04, 0], g); bas.scale.y = -1
      mesh(new THREE.TorusGeometry(R * 0.72, 0.055, 14, 96), joint, [0, h + 0.1, 0], g).rotation.x = Math.PI / 2
      mesh(new THREE.CylinderGeometry(R * 0.6, R * 0.6, h, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: 0.9, roughness: 0.5, side: THREE.DoubleSide }), [0, h / 2, 0], g)
      return g
    }
    const liste: [number, number, number, number, number][] = [[1.15, 2.9, 84, 0.2, 0], [0.75, 1.9, 60, -1.75, 1.0], [0.95, 2.2, 72, 2.5, 0.3], [0.6, 3.3, 48, 1.6, -1.9], [0.85, 2.5, 64, -1.5, -1.6]]
    const gs = liste.map(([R, h, n, x, z]) => { const g = cartouche(R, h, n); g.position.set(x, 0.12, z); s.add(g); return g })
    mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x8b8e90, roughness: 0.6, roughnessMap: bruit(6, 140, 185) }), [0, 0, 0], s).rotation.x = -Math.PI / 2
    projecteur(s, 0xfff0d8, 300, [-7, 7, 5], [0, 1, 0], 0.7); projecteur(s, 0xffffff, 170, [0.5, 5, 9], [0, 1, 0], 0.7)
    return { duree: 3.8, dome: 6, vers: [0, 1, 0], scene: s, fov: 28, ouverture: 0.07, expo: 0.85, bouge: (k) => { gs[0].rotation.y = k * 0.3; return { oeil: [mix(-3.6, -1.6, k), mix(4.2, 3.6, k), mix(6.2, 5.6, k)], cible: [0.2, mix(1.9, 1.75, k), 0], net: mix(6.0, 5.2, k) } } }
  },
  // 5. Le filtre s'assemble
  filtre: ({ blanc, studio }) => {
    const s = base(studio, 0.7, 1.05, 0.4, 0.45)
    const f = filtre(blanc, true); ombres(f.g); s.add(f.g); f.g.rotation.z = Math.PI / 2
    projecteur(s, 0xffffff, 200, [-4, 7, 6]); projecteur(s, 0xffd9a0, 160, [5, 6, -5])
    mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.7, roughnessMap: bruit(6, 140, 185) }), [0, -1.3, 0], s).rotation.x = -Math.PI / 2
    const loin = [2.6, 1.35, -0.1, -1.7, -2.9, -3.45], pres = [0.05, 0.45, 0, 0, -0.82, -0.97]
    return { duree: 4, dome: 6, scene: s, fov: 30, ouverture: 0.05, bouge: (k, t) => {
      f.g.children.forEach((c, i) => { const e = doux((k - 0.08 - Math.abs(i - 2.5) * 0.035) / 0.6); c.position.y = mix(loin[i] ?? 0, pres[i] ?? 0, e) })
      f.g.rotation.x = 0.55 - t * 0.12
      return { oeil: [mix(-3.6, 2.2, k), mix(1.6, 1.1, k), mix(8.6, 5.8, k)], cible: [0, 0, 0] }
    } }
  },
  // 6. Le moteur tourne
  moteur: ({ atelier }) => {
    const s = base(atelier, 2.6, 1.0, 0.12, 0.22)
    const cr = new THREE.Group(); s.add(cr)
    const R = 0.62, B = 2.1, phases = [0, Math.PI, Math.PI, 0], rug = bruit(1, 50, 190)
    const mt = (c: number, r: number) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, roughnessMap: rug })
    const acier = mt(0xc4c8cb, 0.34), sombre = mt(0x5d6164, 0.6), pistons: THREE.Group[] = [], bielles: THREE.Group[] = []
    phases.forEach((ph, i) => {
      const z = (i - 1.5) * 1.75
      const v = new THREE.Group(); v.rotation.z = -ph; v.position.z = z; cr.add(v)
      for (const dz of [-0.34, 0.34]) { const c = new THREE.Shape(); c.absarc(0, R, 0.42, 0, Math.PI); c.lineTo(-0.78, -0.25); c.absarc(0, -0.35, 0.85, Math.PI, Math.PI * 2); c.closePath(); const g = new THREE.ExtrudeGeometry(c, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 32 }); mesh(g, sombre, [0, 0, dz - 0.09], v) }
      mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.7, 40), acier, [0, R, 0], v).rotation.x = Math.PI / 2
      mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.8, 40), acier, [0, 0, z + 0.87], cr).rotation.x = Math.PI / 2
      const p = new THREE.Group(); p.position.z = z; s.add(p); pistons.push(p)
      const prof = [[0, 0.56], [0.3, 0.56], [0.42, 0.61], [0.7, 0.62], [0.74, 0.6], [0.76, 0.56], [0.76, 0.42], [0.7, 0.42], [0.7, 0.36], [0.76, 0.36], [0.76, 0.26], [0.7, 0.26], [0.7, 0.2], [0.76, 0.2], [0.76, 0.1], [0.7, 0.1], [0.7, 0.04], [0.755, 0.04], [0.74, -0.55], [0.62, -0.55], [0.62, 0.1]].reverse().map(([a, b]) => new THREE.Vector2(a, b))
      mesh(new THREE.LatheGeometry(prof, 96), acier, [0, 0, 0], p)
      mesh(new THREE.CylinderGeometry(0.19, 0.19, 1.3, 32), sombre, [0, -0.12, 0], p).rotation.x = Math.PI / 2
      const b = new THREE.Group(); b.position.z = z; s.add(b); bielles.push(b)
      const t = new THREE.Shape(); t.moveTo(-0.2, 0.3); t.lineTo(-0.11, B - 0.25); t.lineTo(0.11, B - 0.25); t.lineTo(0.2, 0.3); t.closePath()
      const tg = new THREE.ExtrudeGeometry(t, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }); tg.translate(0, 0, -0.1); mesh(tg, sombre, [0, 0, 0], b)
      for (const [y, r] of [[0, 0.42], [B, 0.29]]) mesh(new THREE.CylinderGeometry(r, r, 0.3, 40), sombre, [0, y, 0], b).rotation.x = Math.PI / 2
    })
    projecteur(s, 0xfff4e4, 260, [-5, 7, 7], [0, 1, 0], 0.6); projecteur(s, 0xffc070, 260, [6, 3, -4], [0, 1, 0], 0.7)
    return { duree: 4, dome: 7, vers: [0, 1, 0], scene: s, fov: 30, ouverture: 0.035, bouge: (k, t) => {
      const a = t * 4.4
      cr.rotation.z = -a
      phases.forEach((ph, i) => { const q = a + ph, x = Math.sin(q) * R, y = Math.cos(q) * R, h = y + Math.sqrt(B * B - x * x); pistons[i].position.y = h + 0.12; bielles[i].position.x = x; bielles[i].position.y = y; bielles[i].rotation.z = Math.atan2(x, h - y) })
      return { oeil: [mix(-5.2, -3.4, k), mix(3.2, 3.9, k), mix(7.6, 6.8, k)], cible: [0.2, mix(1.4, 1.7, k), mix(1.2, 0.4, k)], net: mix(6.6, 6.0, k) }
    } }
  },
  // 7. L'entrepôt
  entrepot: ({ blanc, noir, depot }) => {
    const s = base(depot, 1.6, 0.8, 0.15, 0.8)
    s.fog = new THREE.Fog(0x8d8a80, 16, 75)
    const rug = bruit(1, 90, 220), fibre = bruit(1, 170, 255, 8).image as HTMLCanvasElement
    const carton = (cb: string, l: HTMLCanvasElement, v: number) => {
      const c = document.createElement('canvas'); c.width = 768; c.height = 600; const x = c.getContext('2d')!
      x.fillStyle = cb; x.fillRect(0, 0, 768, 600); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.55; x.drawImage(fibre, v * 90, 0, 768, 600, 0, 0, 768, 600); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'
      x.drawImage(l, 150, 170, 470, 165); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 768, 5); x.fillRect(0, 595, 768, 5); x.fillRect(0, 0, 4, 600); x.fillRect(764, 0, 4, 600)
      x.fillStyle = 'rgba(214,190,140,.55)'; x.fillRect(340, 0, 88, 110)
      x.fillStyle = '#f1efe8'; x.fillRect(520, 430, 190, 120); x.fillStyle = '#222'; for (let i = 0; i < 40; i++) if (hasard() > 0.4) x.fillRect(535 + i * 4, 445, 2 + (i % 2), 60); x.fillRect(535, 520, 120, 8)
      return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.92 })
    }
    const mts = [carton('#b98a55', noir, 0), carton('#c49763', noir, 1), carton('#22252a', blanc, 2)]
    const futM = new THREE.MeshPhysicalMaterial({ map: texFut(blanc), roughness: 0.75, roughnessMap: rug, clearcoat: 0.2 })
    const N = 15, P = 4, W = 1.36
    const box = mts.map((m) => { const i = new THREE.InstancedMesh(new THREE.BoxGeometry(W, 1.0, 1.25), m, 900); i.count = 0; i.castShadow = i.receiveShadow = true; s.add(i); return i })
    const bois = new THREE.MeshStandardMaterial({ color: 0x9c7a50, roughness: 0.95, map: bruit(2, 150, 255) }), pal = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.05, 1.75), bois, 400), cale = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.12, 0.14), bois, 1200)
    const fg = new THREE.LatheGeometry(profilFut(), 40); { const u = fg.attributes.uv as THREE.BufferAttribute, p = fg.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), p.getY(i) / 3.18) } fg.scale(0.5, 0.5, 0.5)
    const futs = new THREE.InstancedMesh(fg, futM, 300)
    for (const i of [pal, cale, futs]) { i.count = 0; i.castShadow = i.receiveShadow = true; s.add(i) }
    const pose = (i: THREE.InstancedMesh, x: number, y: number, z: number, r = 0) => i.setMatrixAt(i.count++, new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z))
    const bleu = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.65, roughnessMap: rug, metalness: 0.3 }), or = new THREE.MeshStandardMaterial({ color: 0xe09400, roughness: 0.7, roughnessMap: rug })
    for (const c of [-1, 1]) for (let j = 0; j < N; j++) {
      const z = -j * P
      for (const dx of [2.75, 4.55]) { mesh(new THREE.BoxGeometry(0.12, 10.5, 0.12), bleu, [c * dx, 5.25, z + P / 2], s) }
      for (let e = 0; e < 5; e++) {
        const y = e * 2.1
        if (e) for (const dx of [2.75, 4.55]) mesh(new THREE.BoxGeometry(0.08, 0.15, P), or, [c * dx, y - 0.02, z], s)
        for (const dz of [-0.95, 0.95]) {
          if (hasard() < 0.07 && e) continue
          const X = c * (3.62 + (hasard() - 0.5) * 0.12), y0 = y + (e ? 0.06 : 0.01)
          for (const q of [-0.75, 0, 0.75]) pose(cale, X, y0 + 0.06, z + dz + q); pose(pal, X, y0 + 0.145, z + dz)
          if (e === 0 || (e === 2 && j % 4 === 1)) for (const a of [-0.36, 0.36]) for (const b of [-0.42, 0.42]) { if (Math.abs(a) > 0) pose(futs, X + a * 1.0, y0 + 0.17, z + dz + b, c * 0.8 + (hasard() - 0.5) * 0.5) }
          else { const q = Math.floor(hasard() * 3), h = hasard() > 0.35 ? 1 : 0; pose(box[q], X, y0 + 0.67, z + dz, (c * Math.PI) / 2 + (hasard() - 0.5) * 0.06); if (h && e < 4) void 0 }
        }
      }
    }
    futs.geometry.scale(0.78, 1, 0.78)
    for (const c of [-1, 1]) mesh(new THREE.BoxGeometry(0.1, 13, 90), new THREE.MeshStandardMaterial({ color: 0x74777a, roughness: 0.9 }), [c * 6.2, 6.4, -30], s)
    const sol = mesh(new THREE.PlaneGeometry(40, 90), new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.62, roughnessMap: bruit(5, 60, 230), map: bruit(4, 165, 255, 8) }), [0, 0, -30], s); sol.rotation.x = -Math.PI / 2
    for (const x of [-2.2, 2.2]) mesh(new THREE.BoxGeometry(0.1, 0.006, 90), new THREE.MeshStandardMaterial({ color: 0xd99a10, roughness: 0.8, map: bruit(8, 130, 255) }), [x, 0.004, -30], s)
    mesh(new THREE.PlaneGeometry(40, 90), new THREE.MeshStandardMaterial({ color: 0xa9aaa6, roughness: 0.9 }), [0, 12.4, -30], s).rotation.x = Math.PI / 2
    for (let j = 0; j < 15; j++) { mesh(new THREE.BoxGeometry(0.4, 0.08, 2.4), lueur(0xfff7ea, 7), [0, 11.4, 2 - j * 4.2], s).castShadow = false; if (j % 3 === 0) { const l = new THREE.PointLight(0xfff1dc, 120, 26, 1.6); l.position.set(0, 10.6, 2 - j * 4.2); s.add(l) } }
    // Chariot élévateur
    const ch = new THREE.Group(); s.add(ch)
    mesh(new THREE.BoxGeometry(1.15, 0.6, 1.8), or, [0, 0.7, 0], ch); mesh(new THREE.BoxGeometry(1.1, 0.75, 0.6), bleu, [0, 1.05, -0.75], ch); mesh(new THREE.BoxGeometry(1.1, 0.06, 1.3), bleu, [0, 2.2, -0.15], ch); mesh(new THREE.BoxGeometry(0.55, 0.6, 0.12), bleu, [0, 1.4, -0.4], ch)
    for (const x of [-0.5, 0.5]) { for (const z of [-0.75, 0.45]) mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), bleu, [x, 1.6, z], ch); mesh(new THREE.BoxGeometry(0.1, 3.0, 0.12), bleu, [x * 0.8, 1.6, 1.05], ch); mesh(new THREE.BoxGeometry(0.12, 0.05, 1.3), metal(0x555a5e, 0.5), [x * 0.6, 0.3, 1.75], ch); for (const z of [-0.65, 0.65]) mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 32), new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.9 }), [x * 1.1, 0.3, z], ch).rotation.z = Math.PI / 2; mesh(new THREE.SphereGeometry(0.06, 12, 12), lueur(0xfff6e0, 14), [x * 0.75, 1.0, 0.92], ch) }
    mesh(new THREE.BoxGeometry(1.3, 0.12, 1.2), bois, [0, 0.4, 1.95], ch); for (const [x, y] of [[-0.31, 0.72], [0.31, 0.72], [0, 1.24]]) { const m = mesh(new THREE.BoxGeometry(0.6, 0.5, 0.9), mts[x ? 0 : 1], [x, y, 1.95], ch); void m }
    return { duree: 4.2, dome: 11, vers: [0, 3, -5], scene: s, fov: 44, ouverture: 0.03, dx: 0.12, bouge: (k, t) => {
      ch.position.set(0.7, 0, -17 + t * 1.5); ch.rotation.y = -0.06
      return { oeil: [mix(-1.2, -0.7, k), mix(1.55, 1.8, k), mix(4.5, 1.5, k)], cible: [0.3, mix(2.2, 2.0, k), -14], net: mix(14, 11, k) }
    } }
  },
  // 8. La gamme sur l'établi de l'atelier
  gamme: ({ blanc, atelier }) => {
    const s = base(atelier, 4.2, 1.0, 0.1, 0.8)
    const rug = bruit(0.5, 80, 220), grain = bruit(3, 100, 160, 8)
    const pl = mesh(new THREE.BoxGeometry(16, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0xb4b8ba, metalness: 0.95, roughness: 0.62, roughnessMap: bruit(1.2, 60, 230) }), [0, -0.2, -0.2], s); void pl
    const b1 = patine(bidon(blanc).g, rug, grain); b1.position.set(0.1, 1.6, 0); b1.rotation.y = -0.22; s.add(b1)
    const b2 = patine(bidon(blanc).g, rug, grain); b2.position.set(-2.1, 0.99, 0.95); b2.rotation.y = 0.24; b2.scale.setScalar(0.62); s.add(b2)
    const f = filtreFerme(blanc); f.position.set(2.15, 1.03, 0.75); f.rotation.y = -0.4; s.add(f)
    const d = fut(texFut(blanc), rug); d.position.set(2.7, 0, -1.5); d.rotation.y = 1.25; s.add(d)
    projecteur(s, 0xfff2df, 420, [-6, 8, 7], [0, 1, 0], 0.6); projecteur(s, 0xffd7a0, 260, [6, 6, -6], [0, 1, 0], 0.6)
    return { duree: 4.8, dome: 6, vers: [0, 1, 0], scene: s, fov: 30, ouverture: 0.06, bouge: (k) => ({ oeil: [mix(-3.0, 0.9, k), mix(2.1, 2.5, k), mix(9.6, 10.6, k)], cible: [0.4, mix(1.55, 1.7, k), 0], net: mix(9.6, 10.4, k) }) }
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
  const sortie = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: somme.texture }, b: { value: petit[1].texture }, toneMappingExposure: { value: 1 }, e: { value: 1 }, g: { value: 0 }, r: { value: L / H } }, vertexShader: VERT, fragmentShader: `uniform sampler2D t,b;uniform float e,g,r,toneMappingExposure;varying vec2 u;
    #define saturate(a) clamp(a,0.,1.)
    ${THREE.ShaderChunk.tonemapping_pars_fragment.replace('uniform float toneMappingExposure;', '')}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23))+g)*43758.55);}
    void main(){vec3 c=(texture2D(t,u).rgb+texture2D(b,u).rgb*.2)*e*.95;vec2 q=(u-.5)*vec2(min(r,1.4),1.);c*=1.-.6*dot(q,q);c=AgXToneMapping(c);c=pow(max(c,vec3(0.)),vec3(1.18));c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.22),vec3(0.))*vec3(1.,1.02,.94)*1.05;c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(h(u*900.)-.5)*.022;gl_FragColor=vec4(c,1.);}`, depthTest: false }))
  const logo = async (n: string) => {
    const i = new Image(); i.src = `rendus/logo-${n}.png`; await i.decode()
    const c = document.createElement('canvas'); c.width = 1284; c.height = 452
    const l = (452 * i.naturalWidth) / i.naturalHeight
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(i, (1284 - l) / 2, 0, l, 452)
    return c
  }
  const [studio, atelier, depot, ville] = await Promise.all(['studio', 'workshop', 'warehouse', 'city'].map((x) => charger(rendu, x)))
  const o: Outils = { blanc: await logo('blanc'), noir: await logo('noir'), studio, atelier, depot, ville }
  const etat = ((window as unknown as { film: unknown }).film = { fait: 0, total: 0, plan: '', ms: 0, fini: false, erreur: '' })
  const envois: Promise<unknown>[] = []
  try {
    for (const nom of noms) {
      graine = 7 + ORDRE.indexOf(nom) * 131
      const p = plans[nom](o), nb = Math.round(p.duree * IPS), cam = new THREE.PerspectiveCamera(p.fov, L / H, 0.1, 120)
      if (L < H) cam.fov = 2 * Math.atan(Math.tan((p.fov * Math.PI) / 360) * 1.75) * 57.2958
      const voute = new THREE.DirectionalLight(0xffffff, 1); voute.castShadow = true; voute.shadow.mapSize.set(1024, 1024); voute.shadow.radius = 5; voute.shadow.normalBias = 0.03; voute.shadow.bias = -0.0008
      Object.assign(voute.shadow.camera, { left: -p.dome, right: p.dome, top: p.dome, bottom: -p.dome, near: 0.1, far: p.dome * 6 }); p.scene.add(voute, voute.target)
      const c0 = p.scene.userData.ciel as Ciel, dir = new THREE.Vector3()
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
          // Caméra tenue à la main : dérive très légère
          const tr = (p.tenue ?? 1) * 0.0035 * cam.position.distanceTo(D.set(...v.cible))
          cam.position.x += tr * (Math.sin(s * 1.9) + 0.6 * Math.sin(s * 4.3 + 1)); cam.position.y += tr * (Math.sin(s * 2.3 + 2) + 0.5 * Math.sin(s * 5.1)); cam.lookAt(...v.cible); cam.updateMatrixWorld()
          D.set(...v.cible).sub(cam.position); const net = v.net ?? D.length(); D.normalize()
          foyer.copy(cam.position).addScaledVector(D, net)
          X.setFromMatrixColumn(cam.matrixWorld, 0); Y.setFromMatrixColumn(cam.matrixWorld, 1)
          const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n)
          cam.position.addScaledVector(X, Math.cos(a) * r * p.ouverture).addScaledVector(Y, Math.sin(a) * r * p.ouverture); cam.lookAt(foyer)
          const hx = ((i * 0.7548776662) % 1) - 0.5, hy = ((i * 0.5698402910) % 1) - 0.5
          cam.setViewOffset(L, H, -dx + hx, dy + hy, L, H)
          const hy2 = (i + 0.5) / n, ry = Math.sqrt(1 - hy2 * hy2)
          dir.set(Math.cos(a) * ry, hy2, Math.sin(a) * ry)
          const lum = couleurCiel(c0, dir, p.scene.environmentRotation.y)
          voute.color.setRGB(...lum); voute.intensity = 6.283 * p.scene.environmentIntensity
          voute.target.position.set(...(p.vers ?? v.cible)); voute.position.copy(voute.target.position).addScaledVector(dir, p.dome * 3)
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
