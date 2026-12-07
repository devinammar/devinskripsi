import { randomBytes, randomInt } from 'crypto'
import Store from 'electron-store'

type Data = { token?: string }

// token disimpan langsung di electron-store (sisi laptop); di sisi HP disimpan di localStorage
const store = new Store<Data>({ name: 'watchout-pairing' })

const MAKS_GAGAL = 5

function buatKode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

let kodeAktif = buatKode()
let gagal = 0

// token hanya berlaku untuk satu sesi pengawasan: sisa token dihapus saat app dinyalakan
store.delete('token')

export function getKode(): string {
  return kodeAktif
}

// HP mengirim kode -> kalau benar, kembalikan token baru
export function pasangkan(kode: unknown): string | null {
  // satu sesi = satu HP: kalau sudah ada HP yang terpasang, pairing lain ditolak
  if (store.get('token')) return null

  if (typeof kode !== 'string' || kode !== kodeAktif) {
    gagal += 1
    if (gagal >= MAKS_GAGAL) {
      kodeAktif = buatKode()
      gagal = 0
    }
    return null
  }

  const token = randomBytes(32).toString('hex')
  store.set('token', token)
  gagal = 0
  return token // kode tidak berganti, tetap sama sampai sesi berakhir
}

// HP yang sudah dipasangkan pada sesi ini mengirim token (misalnya setelah browser dibuka lagi)
export function tokenValid(token: unknown): boolean {
  const tersimpan = store.get('token')
  return typeof token === 'string' && !!tersimpan && token === tersimpan
}

// sesi baru: token dihapus, kode baru
export function resetPairing(): void {
  store.delete('token')
  kodeAktif = buatKode()
  gagal = 0
}