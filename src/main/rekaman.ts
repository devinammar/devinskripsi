import { createWriteStream, writeFileSync, type WriteStream } from 'fs'
import { join } from 'path'
import { getFolderSesi } from './keputusan'

let aliran: WriteStream | null = null
let folderAktif: string | null = null
let waktuMulai: Date | null = null

function tulisSesi(selesai: Date | null): void {
  if (!folderAktif || !waktuMulai) return

  const data: Record<string, string | number> = {
    rekaman_mulai: waktuMulai.toISOString()
  }
  if (selesai) {
    data.rekaman_selesai = selesai.toISOString()
    data.durasi_detik = Math.round((selesai.getTime() - waktuMulai.getTime()) / 100) / 10
  }

  writeFileSync(join(folderAktif, 'sesi.json'), JSON.stringify(data, null, 2))
}

// dipanggil renderer setelah watch:start; folder sesi sudah dibuat oleh mulaiSesi()
export function rekamMulai(): boolean {
  const folder = getFolderSesi()
  if (!folder) return false

  // kalau ada rekaman sebelumnya yang belum ditutup, tutup dulu
  if (aliran) aliran.end()

  folderAktif = folder
  waktuMulai = new Date()
  aliran = createWriteStream(join(folder, 'rekaman.webm'))
  tulisSesi(null)
  return true
}

export function rekamChunk(data: ArrayBuffer): void {
  aliran?.write(Buffer.from(data))
}

export function rekamSelesai(): void {
  if (!aliran) return
  aliran.end()
  aliran = null
  tulisSesi(new Date())
  folderAktif = null
  waktuMulai = null
}