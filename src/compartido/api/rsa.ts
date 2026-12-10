/** Cifrado RSA-OAEP (SHA-256) con WebCrypto. Solo se usa cuando el servidor lo exige (producción, HTTPS). */

const aBytes = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0))
const aBase64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)))

export async function importarLlave(spkiBase64: string): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) throw new Error('El navegador no ofrece WebCrypto (se requiere HTTPS).')
  return crypto.subtle.importKey('spki', aBytes(spkiBase64), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt'])
}

export async function cifrar(llave: CryptoKey, texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto)
  return aBase64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, llave, datos))
}
