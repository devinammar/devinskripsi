// src/main/rekaman.ts
// Menulis rekaman webcam (potongan dari renderer) ke folder sesi yang sedang berjalan

import { createWriteStream, writeFileSync, type WriteStream } from 'fs'
import { join } from 'path'
import { getFolderSesi } from './keputusan'

let ws: WriteStream | null = null

export function rekamSelesai(): void {
  if (!ws) return
  ws.end()
  ws = null
  console.log('[rekam] selesai')
}

export function rekamMulai(): boolean {
  rekamSelesai()
  const folder = getFolderSesi()
  if (!folder) return false

  ws = createWriteStream(join(folder, 'rekaman.webm'))
  // waktu mulai rekaman (UTC, sama dengan kolom waktu di log_watch.csv) untuk mencocokkan video dengan log
  writeFileSync(
    join(folder, 'sesi.json'),
    JSON.stringify({ rekaman_mulai: new Date().toISOString() }, null, 2)
  )
  console.log('[rekam] mulai:', join(folder, 'rekaman.webm'))
  return true
}

export function rekamChunk(data: ArrayBuffer): void {
  ws?.write(Buffer.from(data))
}