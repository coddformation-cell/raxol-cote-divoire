// Vrais environnements photographiés (Poly Haven, CC0) servant d'éclairage au film.
import * as THREE from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
const sources = import.meta.glob('/node_modules/@pmndrs/assets/hdri/*.exr.js')
export const NOMS = Object.keys(sources).map((k) => k.split('/').pop()!.replace('.exr.js', ''))
export async function ciel(nom: string) {
  const u = ((await sources[`/node_modules/@pmndrs/assets/hdri/${nom}.exr.js`]()) as { default: string }).default
  const t = await new EXRLoader().setDataType(THREE.FloatType).loadAsync(u)
  t.mapping = THREE.EquirectangularReflectionMapping
  return t
}
