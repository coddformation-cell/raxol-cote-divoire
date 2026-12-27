// Détoure le logo fourni (JPEG sur fond blanc) pour le poser sur les objets 3D.
export async function logoCanvas(encre: string): Promise<HTMLCanvasElement> {
  const img = new Image()
  img.src = '/logo.jpeg'
  await img.decode()
  const [sx, sy, sw, sh] = [60, 8, 642, 226].map((v, i) => v * (i % 2 ? img.naturalHeight / 302 : img.naturalWidth / 800))
  const c = document.createElement('canvas')
  c.width = 1284
  c.height = 452
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height)
  const d = g.getImageData(0, 0, c.width, c.height)
  const [er, eg, eb] = encre.match(/\w\w/g)!.map((h) => parseInt(h, 16))
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i], b = d.data[i + 2]
    const t = Math.min(1, Math.max(0, ((255 - b) / 255 - 0.3) / 0.4))
    const jaune = r - b > 80
    d.data[i] = jaune ? 255 : er
    d.data[i + 1] = jaune ? 184 : eg
    d.data[i + 2] = jaune ? 28 : eb
    d.data[i + 3] = t * t * (3 - 2 * t) * 255
  }
  g.putImageData(d, 0, 0)
  return c
}
