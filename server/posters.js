import sharp from 'sharp'
import { randomUUID } from 'node:crypto'

export async function encodePoster(value) {
  if (typeof value !== 'string') return null
  const prefix = /^data:image\/(jpeg|png|webp);base64,/.exec(value)
  if (!prefix) return null
  const bytes = Buffer.from(value.slice(prefix[0].length), 'base64')
  if (!bytes.length || bytes.length > 5 * 1024 ** 2) return null
  try {
    const source = sharp(bytes, { limitInputPixels: 25000000, failOn: 'warning' })
    const info = await source.metadata()
    if (info.format !== prefix[1] || info.pages > 1) return null
    const image = await source.rotate().resize(1920, 1920, {
      fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: 88 }).toBuffer()
    const thumbnail = await sharp(image).resize(720, 720, {
      fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: 82 }).toBuffer()
    return { key: randomUUID(), image, thumbnail }
  } catch {
    return null
  }
}
