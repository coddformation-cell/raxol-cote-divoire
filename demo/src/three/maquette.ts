import * as THREE from 'three'

type V3 = [number, number, number]
const C = {
  laterite: 0xc65a2e, lateriteF: 0x9c4322, lagune: 0x2c9fb0, vert: 0x4f9a4a, vertF: 0x2f7a3e, beton: 0xd9dbd8, betonF: 0xaeb3b2,
  route: 0x4a4e52, blanc: 0xf7f7f4, noir: 0x222528, jaune: 0xffb81c, bois: 0x8a5a35, acier: 0x8d979c, orange: 0xe8702a, verre: 0x8fd0dc, bleu: 0x2f6f9f,
}
const mats = new Map<number, THREE.MeshStandardMaterial>()
const mat = (c: number) => {
  if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }))
  return mats.get(c)!
}
const pose = (p: THREE.Object3D, g: THREE.BufferGeometry, c: number, [x, y, z]: V3) => {
  const m = new THREE.Mesh(g, mat(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  p.add(m)
  return m
}
/** Boîte posée au sol : y est la hauteur de sa base. */
const boite = (p: THREE.Object3D, c: number, [w, h, d]: V3, [x, y, z]: V3) => pose(p, new THREE.BoxGeometry(w, h, d), c, [x, y + h / 2, z])
const cyl = (p: THREE.Object3D, c: number, r: number, h: number, [x, y, z]: V3, r2 = r, n = 12) => pose(p, new THREE.CylinderGeometry(r2, r, h, n), c, [x, y + h / 2, z])
const roue = (p: THREE.Object3D, r: number, e: number, [x, y, z]: V3) => {
  const m = pose(p, new THREE.CylinderGeometry(r, r, e, 14), C.noir, [x, y + r, z])
  m.rotation.x = Math.PI / 2
  const j = pose(p, new THREE.CylinderGeometry(r * 0.45, r * 0.45, e + 0.02, 10), C.beton, [x, y + r, z])
  j.rotation.x = Math.PI / 2
  return m
}
const groupe = (p: THREE.Object3D, [x, y, z]: V3, ry = 0, s = 1) => {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = ry
  g.scale.setScalar(s)
  p.add(g)
  return g
}

function camion(p: THREE.Object3D, pos: V3, ry: number, remorque: number, s = 1) {
  const g = groupe(p, pos, ry, s)
  boite(g, C.jaune, [0.62, 0.72, 0.72], [1.28, 0.2, 0])
  boite(g, C.verre, [0.04, 0.26, 0.6], [1.6, 0.56, 0])
  boite(g, C.noir, [2.9, 0.1, 0.5], [0.1, 0.18, 0])
  boite(g, remorque, [2.1, 0.86, 0.74], [-0.18, 0.28, 0])
  for (const x of [1.25, 0.55, -0.7, -1.02]) for (const z of [-0.33, 0.33]) roue(g, 0.15, 0.12, [x, 0, z])
  return g
}
function palmier(p: THREE.Object3D, [x, y, z]: V3, s = 1) {
  const g = groupe(p, [x, y, z], x * 7 + z * 3, s)
  cyl(g, C.bois, 0.09, 1.3, [0, 0, 0], 0.055, 7)
  for (let i = 0; i < 7; i++) {
    const b = groupe(g, [0, 1.3, 0], (i / 7) * Math.PI * 2)
    const f = pose(b, new THREE.ConeGeometry(0.13, 0.85, 4), i % 2 ? C.vert : C.vertF, [0.36, 0, 0])
    f.rotation.z = -Math.PI / 2 - 0.38
    f.scale.z = 0.35
  }
  return g
}
function pelle(p: THREE.Object3D, pos: V3, ry: number, s = 1) {
  const g = groupe(p, pos, ry, s)
  for (const z of [-0.36, 0.36]) boite(g, C.noir, [1.3, 0.28, 0.24], [0, 0, z])
  const t = groupe(g, [0, 0.3, 0])
  boite(t, C.jaune, [1.1, 0.42, 0.8], [-0.12, 0, 0])
  boite(t, C.noir, [0.32, 0.4, 0.8], [-0.62, 0.05, 0])
  boite(t, C.verre, [0.42, 0.46, 0.34], [0.2, 0.42, 0.2])
  const fl = groupe(t, [0.4, 0.3, -0.12])
  fl.rotation.z = 0.85
  boite(fl, C.jaune, [1.35, 0.17, 0.16], [0.65, -0.08, 0])
  const br = groupe(fl, [1.3, 0, 0])
  br.rotation.z = -1.9
  boite(br, C.jaune, [1.0, 0.13, 0.13], [0.45, -0.06, 0])
  const go = groupe(br, [0.95, 0, 0])
  boite(go, C.acier, [0.32, 0.32, 0.4], [0.05, -0.26, 0])
  return { t, fl, br }
}

type Anim = (t: number) => void

const zones: ((g: THREE.Group, a: Anim[]) => void)[] = [
  // Port
  (g, a) => {
    boite(g, C.beton, [6, 0.12, 2.5], [0, 0, -1.75])
    boite(g, C.betonF, [6, 0.16, 0.14], [0, 0, -0.5])
    const nav = groupe(g, [0.2, -0.1, 1.25])
    const co = new THREE.Shape()
    co.moveTo(-2.4, -0.62); co.lineTo(1.6, -0.62); co.lineTo(2.5, 0); co.lineTo(1.6, 0.62); co.lineTo(-2.4, 0.62)
    const cg = new THREE.ExtrudeGeometry(co, { depth: 0.55, bevelEnabled: false })
    cg.rotateX(-Math.PI / 2)
    pose(nav, cg, C.noir, [0, 0, 0])
    boite(nav, C.blanc, [0.6, 1.15, 1], [-1.95, 0.55, 0])
    boite(nav, C.verre, [0.62, 0.2, 0.9], [-1.94, 1.35, 0])
    const cols = [C.jaune, C.orange, C.bleu, C.blanc, C.laterite]
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < (i === 3 ? 1 : 2); k++)
      boite(nav, cols[(i * 2 + j + k * 3) % 5], [0.68, 0.32, 0.46], [-1.15 + i * 0.73, 0.56 + k * 0.33, -0.27 + j * 0.54])
    for (let i = 0; i < 6; i++) boite(g, cols[(i * 2) % 5], [0.7, 0.34, 0.46], [-2.4 + (i % 3) * 0.78, 0.12 + (i > 2 ? 0.35 : 0), -2.5])
    const gr = groupe(g, [1.3, 0.12, -1])
    for (const x of [-0.55, 0.55]) for (const z of [-0.4, 0.4]) boite(gr, C.jaune, [0.12, 2.3, 0.12], [x, 0, z])
    boite(gr, C.jaune, [1.3, 0.16, 1], [0, 2.25, 0])
    boite(gr, C.jaune, [0.3, 0.16, 4], [0, 2.4, 0.9])
    const ch = groupe(gr, [0, 0, 0])
    boite(ch, C.noir, [0.36, 0.16, 0.36], [0, 2.24, 0])
    boite(ch, C.noir, [0.03, 0.85, 0.03], [0, 1.4, 0])
    boite(ch, C.orange, [0.66, 0.32, 0.44], [0, 1.1, 0])
    a.push((t) => { ch.position.z = 1.15 + Math.sin(t * 0.6) * 1.1; nav.position.y = -0.1 + Math.sin(t * 1.2) * 0.035 })
  },
  // Chantier
  (g, a) => {
    boite(g, C.betonF, [2.5, 0.12, 2.3], [-1.4, 0, -1.3])
    for (let e = 0; e < 3; e++) {
      for (const x of [-2.4, -1.4, -0.4]) for (const z of [-2.2, -0.45]) boite(g, C.beton, [0.18, 0.8, 0.18], [x, 0.12 + e * 0.92, z])
      boite(g, e === 2 ? C.blanc : C.beton, [2.4, 0.12, 2.1], [-1.4, 0.92 + e * 0.92, -1.32])
    }
    const gr = groupe(g, [1.1, 0, -2])
    boite(gr, C.betonF, [0.7, 0.2, 0.7], [0, 0, 0])
    boite(gr, C.jaune, [0.2, 4.2, 0.2], [0, 0.2, 0])
    const f = groupe(gr, [0, 4.4, 0])
    boite(f, C.jaune, [3.4, 0.16, 0.16], [-1.1, 0, 0])
    boite(f, C.jaune, [1, 0.16, 0.16], [0.6, 0, 0])
    boite(f, C.betonF, [0.4, 0.45, 0.36], [0.95, -0.25, 0])
    boite(f, C.noir, [0.03, 1.1, 0.03], [-2, -1.1, 0])
    boite(f, C.orange, [0.6, 0.08, 0.3], [-2, -1.18, 0])
    const p = pelle(g, [0.9, 0, 1.2], 0.35, 1)
    const tas = pose(g, new THREE.ConeGeometry(0.75, 0.7, 8), C.lateriteF, [-1.7, 0.35, 1.5])
    tas.rotation.y = 1
    a.push((t) => { f.rotation.y = Math.sin(t * 0.25) * 0.5; p.t.rotation.y = Math.sin(t * 0.5) * 0.5; p.br.rotation.z = -1.9 + Math.sin(t * 0.9) * 0.25 })
  },
  // Mine
  (g, a) => {
    ;[[5.4, 0], [4.2, 0.45], [2.9, 0.9], [1.7, 1.35]].forEach(([w, y], i) => pose(g, new THREE.CylinderGeometry(w / 2 - 0.18, w / 2, 0.45, 9), i % 2 ? C.lateriteF : C.laterite, [-0.5, y + 0.225, -0.7]).scale.set(0.85, 1, 0.68))
    const conv = boite(g, C.acier, [3, 0.1, 0.36], [1.15, 1.1, 0.3])
    conv.rotation.z = -0.5
    conv.rotation.y = -0.5
    pose(g, new THREE.ConeGeometry(0.62, 0.7, 9), C.betonF, [2.2, 0.35, 0.95])
    const d = groupe(g, [-0.9, 0, 1.95])
    boite(d, C.noir, [1.7, 0.18, 0.7], [0, 0.36, 0])
    const be = boite(d, C.jaune, [1.25, 0.5, 1.05], [-0.25, 0.58, 0])
    be.rotation.z = 0.1
    pose(d, new THREE.DodecahedronGeometry(0.42), C.lateriteF, [-0.25, 1.1, 0])
    boite(d, C.jaune, [0.42, 0.62, 0.9], [0.68, 0.4, 0])
    boite(d, C.verre, [0.04, 0.24, 0.6], [0.9, 0.7, 0])
    for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) roue(d, 0.34, 0.26, [x, 0, z])
    a.push((t) => { d.position.x = Math.sin(t * 0.35) * 1.3 })
  },
  // Plantation
  (g, a) => {
    for (let i = 0; i < 5; i++) boite(g, i % 2 ? C.vertF : C.lateriteF, [5.4, 0.08, 0.3], [0, 0, 0.45 + i * 0.5])
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) palmier(g, [-2.2 + i * 1.35 + j * 0.4, 0, -2.2 + j * 1.15], 0.95 + ((i * 3 + j) % 3) * 0.13)
    const ca = groupe(g, [2.2, 0, -0.9], -0.3)
    boite(ca, C.blanc, [1, 0.6, 0.8], [0, 0, 0])
    const to = pose(ca, new THREE.ConeGeometry(0.88, 0.5, 4), C.laterite, [0, 0.85, 0])
    to.rotation.y = Math.PI / 4
    const tr = groupe(g, [0, 0.08, 1.45])
    boite(tr, C.jaune, [0.8, 0.34, 0.4], [0.25, 0.34, 0])
    boite(tr, C.jaune, [0.45, 0.2, 0.62], [-0.3, 0.36, 0])
    boite(tr, C.verre, [0.4, 0.42, 0.5], [-0.28, 0.62, 0])
    boite(tr, C.noir, [0.5, 0.06, 0.62], [-0.28, 1.04, 0])
    for (const z of [-0.38, 0.38]) { roue(tr, 0.36, 0.18, [-0.35, 0, z]); roue(tr, 0.2, 0.14, [0.5, 0, z]) }
    a.push((t) => { const k = Math.sin(t * 0.3); tr.position.x = k * 1.9; tr.rotation.y = Math.cos(t * 0.3) >= 0 ? 0 : Math.PI })
  },
  // Garage
  (g, a) => {
    boite(g, C.beton, [5.4, 0.1, 5], [0, 0, 0])
    boite(g, C.blanc, [4.4, 2, 0.14], [0, 0.1, -2.1])
    boite(g, C.blanc, [0.14, 2, 2.6], [-2.2, 0.1, -0.86])
    boite(g, C.noir, [4.7, 0.14, 1.5], [0, 2.1, -1.5])
    boite(g, C.jaune, [4.7, 0.42, 0.1], [0, 2.1, -0.72])
    for (let i = 0; i < 3; i++) {
      boite(g, C.acier, [1.5, 0.05, 0.36], [-1.2, 0.55 + i * 0.45, -1.85])
      for (let k = 0; k < 5; k++) boite(g, (k + i) % 3 ? C.noir : C.jaune, [0.17, 0.26, 0.2], [-1.75 + k * 0.27, 0.6 + i * 0.45, -1.85])
    }
    for (const x of [0.5, 2.1]) boite(g, C.jaune, [0.16, 1.6, 0.2], [x, 0.1, -0.7])
    const v = groupe(g, [1.3, 0.8, -0.4], Math.PI / 2)
    const auto = (p: THREE.Object3D, c: number) => {
      boite(p, c, [1.7, 0.3, 0.76], [0, 0.18, 0])
      boite(p, C.verre, [0.95, 0.28, 0.68], [-0.08, 0.48, 0])
      boite(p, c, [0.85, 0.05, 0.68], [-0.08, 0.76, 0])
      for (const x of [-0.52, 0.52]) for (const z of [-0.36, 0.36]) roue(p, 0.17, 0.12, [x, 0, z])
    }
    auto(v, C.orange)
    auto(groupe(g, [-1.1, 0.1, 1.2], 0.35), C.bleu)
    for (let i = 0; i < 3; i++) { cyl(g, C.noir, 0.24, 0.5, [1.2 + i * 0.55, 0.1, 1.9]); cyl(g, i === 1 ? C.jaune : C.blanc, 0.245, 0.2, [1.2 + i * 0.55, 0.6, 1.9]) }
    a.push((t) => { v.position.y = 0.65 + Math.sin(t * 0.5) * 0.3 })
  },
  // Route
  (g, a) => {
    boite(g, C.route, [6, 0.06, 2.4], [0, 0, 0.5])
    for (let i = 0; i < 6; i++) boite(g, C.blanc, [0.5, 0.02, 0.07], [-2.5 + i, 0.06, 0.5])
    boite(g, C.beton, [1.8, 0.1, 1.2], [1.4, 0, -1.9])
    for (const x of [0.75, 2.05]) boite(g, C.blanc, [0.12, 1.3, 0.12], [x, 0.1, -1.9])
    boite(g, C.jaune, [1.9, 0.22, 1.2], [1.4, 1.35, -1.9])
    for (const x of [1.15, 1.65]) boite(g, C.noir, [0.22, 0.55, 0.26], [x, 0.1, -1.9])
    palmier(g, [-2.3, 0, -1.9], 1.2); palmier(g, [-1.2, 0, -2.3], 1); palmier(g, [-2.4, 0, 2.4], 1.05); palmier(g, [0.4, 0, 2.5], 0.9)
    const c1 = camion(g, [0, 0.06, 1.1], 0, C.blanc, 0.9)
    const c2 = camion(g, [0, 0.06, -0.1], Math.PI, C.noir, 0.9)
    // Les camions rétrécissent aux bords de la tuile au lieu de la dépasser
    const route = (o: THREE.Group, s: number) => { const x = ((((s + 3) % 6) + 6) % 6) - 3; o.position.x = x * 0.95; o.scale.setScalar(0.9 * Math.min(1, Math.max(0.001, (3 - Math.abs(x)) * 1.1))) }
    a.push((t) => { route(c1, t * 0.8); route(c2, 1.5 - t * 0.65) })
  },
]
const dent = (p: THREE.Object3D, c: number, r: number, e: number, pos: V3, n = 14) => {
  const g = groupe(p, pos)
  const d = pose(g, new THREE.CylinderGeometry(r, r, e, 28), c, [0, 0, 0])
  d.rotation.x = Math.PI / 2
  const o = pose(g, new THREE.CylinderGeometry(r * 0.3, r * 0.3, e + 0.06, 16), C.noir, [0, 0, 0])
  o.rotation.x = Math.PI / 2
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const t = pose(g, new THREE.BoxGeometry(r * 0.22, r * 0.2, e), c, [Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0])
    t.rotation.z = a
  }
  return g
}
const murs = (g: THREE.Group) => {
  boite(g, C.blanc, [6, 2.6, 0.14], [0, 0, -2.95])
  boite(g, C.blanc, [0.14, 2.6, 5.9], [-2.95, 0, 0])
  for (const x of [-1.6, 0.2, 2]) boite(g, C.betonF, [1, 0.8, 0.04], [x, 1.4, -2.86])
}

// Atelier ouvert : un circuit de la machine par pièce, gris et jaune
const circuits: ((g: THREE.Group, a: Anim[]) => void)[] = [
  // Moteur
  (g, a) => {
    murs(g)
    boite(g, C.betonF, [3.8, 0.3, 2], [0, 0, 0])
    boite(g, C.acier, [3.2, 0.8, 1.3], [0, 0.3, 0])
    boite(g, C.noir, [3, 0.3, 1.1], [0, 1.1, 0])
    const pistons: THREE.Object3D[] = []
    for (let i = 0; i < 4; i++) {
      cyl(g, C.betonF, 0.3, 0.45, [-1.1 + i * 0.73, 1.4, 0], 0.3, 20)
      const p = groupe(g, [-1.1 + i * 0.73, 1.75, 0])
      cyl(p, C.jaune, 0.25, 0.32, [0, 0, 0], 0.25, 20)
      pistons.push(p)
    }
    const v = dent(g, C.jaune, 0.62, 0.16, [1.75, 0.85, 0])
    v.rotation.y = Math.PI / 2
    cyl(g, C.jaune, 0.28, 0.65, [-0.9, 0.3, 1.05], 0.28, 20)
    cyl(g, C.noir, 0.29, 0.14, [-0.9, 0.95, 1.05], 0.29, 20)
    a.push((t) => { pistons.forEach((p, i) => (p.position.y = 1.72 + Math.sin(t * 4 + (i % 2) * Math.PI) * 0.16)); v.children.forEach(() => 0); v.rotation.x = t * 1.5 })
  },
  // Transmission
  (g, a) => {
    murs(g)
    boite(g, C.betonF, [4.2, 0.35, 1.6], [0, 0, 0])
    for (const x of [-1.9, 1.9]) boite(g, C.acier, [0.25, 1.9, 1.2], [x, 0.35, 0])
    const r1 = dent(g, C.jaune, 0.82, 0.3, [-0.72, 1.35, 0.1], 18)
    const r2 = dent(g, C.acier, 0.52, 0.3, [0.78, 1.35, 0.1], 11)
    const r3 = dent(g, C.noir, 0.4, 0.26, [0.78, 1.35, -0.35], 9)
    for (let i = 0; i < 3; i++) { cyl(g, C.noir, 0.22, 0.5, [-1 + i * 0.6, 0, 2], 0.22, 16); cyl(g, C.jaune, 0.1, 0.1, [-1 + i * 0.6, 0.5, 2]) }
    a.push((t) => { r1.rotation.z = t * 0.6; r2.rotation.z = -t * 0.95 + 0.2; r3.rotation.z = -t * 0.95 })
  },
  // Hydraulique
  (g, a) => {
    murs(g)
    const cu = pose(g, new THREE.CylinderGeometry(0.65, 0.65, 2.4, 24), C.beton, [-1.2, 1.05, -1.4])
    cu.rotation.z = Math.PI / 2
    for (const x of [-2, -0.4]) boite(g, C.noir, [0.2, 0.5, 1], [x, 0, -1.4])
    for (let i = 0; i < 3; i++) cyl(g, C.jaune, 0.2, 0.75, [0.9 + i * 0.6, 0.3, -1.8], 0.2, 18)
    boite(g, C.acier, [2, 0.3, 0.5], [1.5, 0, -1.8])
    const ver = groupe(g, [-1.7, 0.6, 1.1])
    const corps = pose(ver, new THREE.CylinderGeometry(0.32, 0.32, 2, 22), C.jaune, [1, 0, 0])
    corps.rotation.z = Math.PI / 2
    const tige = groupe(ver, [2, 0, 0])
    const ti = pose(tige, new THREE.CylinderGeometry(0.13, 0.13, 1.6, 18), C.acier, [0.2, 0, 0])
    ti.rotation.z = Math.PI / 2
    boite(tige, C.noir, [0.25, 0.6, 0.6], [1, -0.3, 0])
    for (const x of [-1.5, 0]) boite(g, C.betonF, [0.3, 0.35, 0.9], [x, 0, 1.1])
    a.push((t) => { tige.position.x = 1.9 + Math.sin(t * 0.9) * 0.42 })
  },
  // Carburant
  (g, a) => {
    murs(g)
    cyl(g, C.blanc, 1, 2, [-1.4, 0, -1.3], 1, 32)
    cyl(g, C.jaune, 1.02, 0.4, [-1.4, 0.9, -1.3], 1.02, 32)
    boite(g, C.acier, [2.6, 0.12, 0.12], [0.5, 0.5, -0.3])
    for (let i = 0; i < 2; i++) { cyl(g, C.jaune, 0.26, 0.8, [0.4 + i * 0.8, 0.55, -0.3], 0.26, 20); cyl(g, C.noir, 0.28, 0.16, [0.4 + i * 0.8, 1.35, -0.3], 0.28, 20) }
    boite(g, C.noir, [0.8, 1.6, 0.6], [1.9, 0, 1])
    boite(g, C.jaune, [0.82, 0.35, 0.62], [1.9, 1.3, 1])
    const j = boite(g, C.blanc, [0.5, 0.3, 0.04], [1.9, 0.85, 1.31])
    boite(g, C.betonF, [1.2, 0.5, 0.8], [-1, 0, 1.4])
    a.push((t) => { j.scale.x = 0.75 + Math.sin(t * 1.6) * 0.25 })
  },
  // Air
  (g, a) => {
    murs(g)
    const fa = groupe(g, [-1.2, 1, -0.8])
    const c1 = pose(fa, new THREE.CylinderGeometry(0.72, 0.72, 1.7, 28), C.jaune, [0, 0, 0])
    c1.rotation.z = Math.PI / 2
    for (let i = 0; i < 5; i++) { const an = pose(fa, new THREE.CylinderGeometry(0.76, 0.76, 0.07, 28), C.noir, [-0.6 + i * 0.3, 0, 0]); an.rotation.z = Math.PI / 2 }
    for (const x of [-1.8, -0.6]) boite(g, C.acier, [0.18, 0.5, 0.8], [x, 0, -0.8])
    const tu = pose(g, new THREE.CylinderGeometry(0.3, 0.3, 2.3, 20), C.acier, [0.75, 1, -0.8])
    tu.rotation.z = Math.PI / 2
    const h = groupe(g, [2.1, 1, -0.8])
    boite(h, C.noir, [0.35, 1.5, 1.5], [0, -0.75, 0])
    const pal = groupe(h, [-0.25, 0, 0])
    for (let i = 0; i < 5; i++) { const b = groupe(pal, [0, 0, 0]); b.rotation.x = (i / 5) * Math.PI * 2; boite(b, C.jaune, [0.05, 0.6, 0.22], [0, 0.05, 0]) }
    for (let i = 0; i < 3; i++) boite(g, i === 1 ? C.jaune : C.beton, [0.9, 0.16, 1], [-1.6 + i * 1.3, 0, 1.6])
    a.push((t) => { pal.rotation.x = t * 5 })
  },
  // Refroidissement
  (g, a) => {
    murs(g)
    boite(g, C.noir, [3, 2, 0.3], [-0.4, 0.2, -0.9])
    for (let i = 0; i < 9; i++) boite(g, C.acier, [0.1, 1.7, 0.34], [-1.65 + i * 0.31, 0.35, -0.9])
    const ve = groupe(g, [-0.4, 1.2, -0.5])
    for (let i = 0; i < 6; i++) { const b = groupe(ve, [0, 0, 0]); b.rotation.z = (i / 6) * Math.PI * 2; boite(b, C.jaune, [0.26, 0.8, 0.06], [0, 0.05, 0]) }
    pose(ve, new THREE.CylinderGeometry(0.18, 0.18, 0.2, 16), C.noir, [0, 0, 0.05]).rotation.x = Math.PI / 2
    const cs = [C.bleu, C.jaune, C.laterite]
    cs.forEach((c, i) => { boite(g, c, [0.55, 0.75, 0.4], [-1.4 + i * 0.85, 0, 1.4]); cyl(g, C.noir, 0.1, 0.12, [-1.4 + i * 0.85, 0.75, 1.4]) })
    cyl(g, C.beton, 0.5, 1.5, [2.1, 0, 0.6], 0.5, 24)
    a.push((t) => { ve.rotation.z = -t * 3 })
  },
]
const solsC = [C.beton, C.betonF, C.beton, C.betonF, C.beton, C.betonF]
const sols = [C.lagune, C.laterite, C.laterite, C.vert, C.betonF, C.vert]
const PAS = 6.35
const centre = (i: number) => new THREE.Vector3(((i % 3) - 1) * PAS, 0, (Math.floor(i / 3) - 0.5) * PAS)

export type Options = { jeu: 'activites' | 'solutions'; reduit: boolean; choisir?: (i: number) => void; fixe?: number; zoomFixe?: number }
export function creerMaquette(canvas: HTMLCanvasElement, { jeu, reduit, choisir, fixe = -1, zoomFixe = 2.1 }: Options) {
  const lesZones = jeu === 'activites' ? zones : circuits
  const lesSols = jeu === 'activites' ? sols : solsC
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  rendu.shadowMap.enabled = true
  rendu.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c3a8, 1.9))
  const s = new THREE.DirectionalLight(0xfff1d6, 2.7)
  s.position.set(-9, 16, 8)
  s.castShadow = true
  s.shadow.mapSize.set(2048, 2048)
  s.shadow.bias = -0.0008
  s.shadow.normalBias = 0.03
  Object.assign(s.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 45 })
  scene.add(s)
  const anims: Anim[] = []
  const tuiles = lesZones.map((z, i) => {
    const g = new THREE.Group()
    g.position.copy(centre(i))
    boite(g, lesSols[i], [6.1, 0.3, 6.1], [0, -0.3, 0])
    boite(g, jeu === 'activites' ? C.lateriteF : C.betonF, [6.1, 0.5, 6.1], [0, -0.8, 0])
    z(g, anims)
    g.traverse((o) => (o.userData.zone = i))
    scene.add(g)
    return g
  })
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -40, 80)
  const dir = new THREE.Vector3(10, 11, 14).normalize()
  const vise = new THREE.Vector3(), but = new THREE.Vector3()
  if (fixe >= 0) { vise.copy(centre(fixe)).setY(1); but.copy(vise) }
  let zoom = fixe >= 0 ? zoomFixe : 1, butZoom = zoom, sel = -1, survol = -1, raf = 0, actif = false, mort = false, W = 0, H = 0, dernier = performance.now()
  const t0 = performance.now()
  const image = () => {
    raf = 0
    if (mort) return
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) {
      W = canvas.clientWidth
      H = canvas.clientHeight
      rendu.setPixelRatio(Math.min(devicePixelRatio, 1.75))
      rendu.setSize(W, H, false)
    }
    const dt = Math.min(0.1, (performance.now() - dernier) / 1000)
    dernier = performance.now()
    const k = reduit ? 1 : 1 - Math.exp(-dt * 4.5)
    vise.lerp(but, k)
    zoom += (butZoom - zoom) * k
    const h = Math.max(15.5, 24 / (W / H)) / zoom, w = (h * W) / H
    Object.assign(cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    cam.updateProjectionMatrix()
    cam.position.copy(vise).addScaledVector(dir, 20)
    cam.lookAt(vise)
    tuiles.forEach((g, i) => (g.position.y += ((i === sel ? 0.45 : i === survol ? 0.25 : 0) - g.position.y) * (reduit ? 1 : 0.15)))
    const t = reduit ? 1 : (performance.now() - t0) / 1000
    anims.forEach((a) => a(t))
    rendu.render(scene, cam)
    if (actif && !reduit) raf = requestAnimationFrame(image)
  }
  const demande = () => { if (!raf && !mort) raf = requestAnimationFrame(image) }
  const ray = new THREE.Raycaster()
  const zoneSous = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam)
    return (ray.intersectObjects(tuiles, true)[0]?.object.userData.zone as number) ?? -1
  }
  const bouge = (e: PointerEvent) => { survol = zoneSous(e); canvas.style.cursor = survol >= 0 ? 'pointer' : ''; demande() }
  const sort = () => { survol = -1; demande() }
  const clic = (e: MouseEvent) => { const z = zoneSous(e); if (z >= 0 || sel >= 0) choisir?.(z === sel ? -1 : z) }
  if (choisir) {
    canvas.addEventListener('pointermove', bouge)
    canvas.addEventListener('pointerleave', sort)
    canvas.addEventListener('click', clic)
  }
  addEventListener('resize', demande)
  demande()
  return {
    choisir(i: number) {
      sel = i
      if (i < 0) but.set(0, 0, 0)
      else but.copy(centre(i)).setY(1)
      butZoom = i < 0 ? 1 : 1.75
      demande()
    },
    /** Image fixe pour les vignettes : zone -1 = vue d'ensemble. */
    photo(z: number, w: number, h: number, zm: number) {
      rendu.setPixelRatio(1)
      rendu.setSize(w, h, false)
      W = H = 0
      vise.copy(z < 0 ? new THREE.Vector3() : centre(z).setY(1))
      const hh = Math.max(15.5, 24 / (w / h)) / zm, ww = (hh * w) / h
      Object.assign(cam, { left: -ww / 2, right: ww / 2, top: hh / 2, bottom: -hh / 2 })
      cam.updateProjectionMatrix()
      cam.position.copy(vise).addScaledVector(dir, 20)
      cam.lookAt(vise)
      anims.forEach((f) => f(1.3))
      rendu.render(scene, cam)
    },
    actif(a: boolean) { actif = a; if (a) demande() },
    detruire() {
      mort = true
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', bouge)
      canvas.removeEventListener('pointerleave', sort)
      canvas.removeEventListener('click', clic)
      removeEventListener('resize', demande)
      scene.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
      rendu.dispose()
    },
  }
}
export type Maquette = ReturnType<typeof creerMaquette>
