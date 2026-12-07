import { safeStorage } from 'electron'
import Store from 'electron-store'

type Data = {
  enrollment?: {
    embeddings: string // terenkripsi (base64)
    photos: string[] // 3 foto, masing-masing terenkripsi (base64)
    enrolledAt: string
  }
}

const store = new Store<Data>({ name: 'watchout-data' })

const enc = (teks: string): string => safeStorage.encryptString(teks).toString('base64')
const dec = (b64: string): string => safeStorage.decryptString(Buffer.from(b64, 'base64'))

export function saveEnrollment(photos: string[], embeddings: number[][]): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Enkripsi tidak tersedia di perangkat ini')
  }
  store.set('enrollment', {
    embeddings: enc(JSON.stringify(embeddings)),
    photos: photos.map(enc),
    enrolledAt: new Date().toISOString()
  })
}

export function hasEnrollment(): boolean {
  return store.has('enrollment')
}

export function getPhotos(): string[] {
  const e = store.get('enrollment')
  return e ? e.photos.map(dec) : []
}

export function getEmbeddings(): number[][] | null {
  const e = store.get('enrollment')
  return e ? JSON.parse(dec(e.embeddings)) : null
}

export function resetEnrollment(): void {
  store.delete('enrollment')
}