const subtle = crypto.subtle
const rsa = {name: 'RSA-OAEP', hash: 'SHA-256'}
const keys = subtle.generateKey({
  ...rsa, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])
}, false, ['encrypt','decrypt'])

function bytes(packet) {
  return Uint8Array.from(atob(packet), c => c.charCodeAt(0))
}

export async function digest(packet) {
  const hash = await subtle.digest('SHA-256', new TextEncoder().encode(packet))
  return Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2,'0')).join('')
}

export async function seal(payment) {
  const raw = crypto.getRandomValues(new Uint8Array(32))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const wrapped = await subtle.encrypt(rsa, (await keys).publicKey, raw)
  const data = new TextEncoder().encode(JSON.stringify(payment))
  const payload = await subtle.encrypt({name:'AES-GCM', iv}, key, data)
  return btoa(String.fromCharCode(...new Uint8Array(wrapped), ...iv, ...new Uint8Array(payload)))
}

export async function open(packet) {
  const data = bytes(packet)
  const raw = await subtle.decrypt(rsa, (await keys).privateKey, data.slice(0,256))
  const key = await subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  const plain = await subtle.decrypt({name:'AES-GCM', iv:data.slice(256,268)}, key, data.slice(268))
  return JSON.parse(new TextDecoder().decode(plain))
}
