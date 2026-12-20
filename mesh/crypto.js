import { generateKeyPairSync, createCipheriv, createDecipheriv, randomBytes,
  publicEncrypt, privateDecrypt, createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'

mkdirSync('.keys', { recursive: true, mode: 0o700 })
const path = '.keys/mesh.pem'
if (!existsSync(path)) {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 })
  writeFileSync(path, pair.privateKey.export({ type: 'pkcs8', format: 'pem' }),
    { flag: 'wx', mode: 0o600 })
}
const rsa = { key: readFileSync(path), oaepHash: 'sha256' }
export const digest = packet => createHash('sha256').update(packet).digest('hex')

export function seal(payment) {
  const key = randomBytes(32)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(payment)), cipher.final()])
  return Buffer.concat([publicEncrypt(rsa, key), iv, cipher.getAuthTag(), body]).toString('base64')
}

export function open(packet) {
  const bytes = Buffer.from(packet, 'base64')
  const key = privateDecrypt(rsa, bytes.subarray(0, 256))
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(256, 268))
  cipher.setAuthTag(bytes.subarray(268, 284))
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(284)), cipher.final()]).toString())
}
