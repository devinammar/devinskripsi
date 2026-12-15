// =========================================================
// ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
// =========================================================

// src/main/keputusan.ts
// Lapisan keputusan: hasil pengenalan wajah dari Python -> perlu kirim notifikasi ke HP atau tidak
// Juga mencatat log sesi (wajah, notifikasi, statistik video HP)

import { app } from 'electron'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { appendFile } from 'fs/promises'
import { join } from 'path'
import { sendAlert } from './server'

// ===== PARAMETER (catat di Bab 3 / Bab 4) =====
const KONFIRMASI_N = 1 // ASING harus muncul berturut-turut sebanyak ini sebelum notifikasi
const BLUR_MIN = 0 // wajah dengan ketajaman di bawah ini tidak dinilai (0 = nonaktif)
const KEDALUWARSA_MS = 5_000 // rangkaian ASING dianggap putus kalau tidak ada ASING baru selama ini
const JEDA_ALERT_MS = 10_000 // jeda minimal antar notifikasi
const PESAN_ALERT = 'Terdapat orang yang bukan pemilik perangkat'
// ==============================================

type Wajah = { pemilik: boolean; tajam: number; kemiripan: number; lebar: number; conf: number }
type Orang = { wajah: Wajah[] }
export type HasilFrame = { orang: Orang[]; ms?: { total?: number } }

const HEADER =
  'waktu,n_orang,n_wajah,n_asing_mentah,n_buram,asing_valid,beruntun,alert,deteksi_ke_alert_ms,total_ms'
const HEADER_WAJAH = 'waktu,kemiripan,tajam,lebar,conf,pemilik'
const HEADER_NOTIF = 'waktu_kirim,sampai,rtt_ms'
const HEADER_VIDEO = 'waktu,fps,jitter_buffer_ms,rtt_ms,estimasi_latensi_ms'

let beruntun = 0
let asingSejak = 0
let terakhirAsing = 0
let terakhirAlert = 0
let fileLog: string | null = null // log utama sesi yang sedang berjalan
let folderSesi: string | null = null // folder sesi yang sedang berjalan

export function resetKeputusan(): void {
  beruntun = 0
  asingSejak = 0
  terakhirAsing = 0
  terakhirAlert = 0
}

// dipanggil tiap Mode Pengawasan dimulai: folder dan file log baru untuk sesi ini
export function mulaiSesi(): void {
  resetKeputusan()
  const t = new Date()
  const p = (n: number): string => String(n).padStart(2, '0')
  const nama =
    `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}` +
    `_${p(t.getHours())}${p(t.getMinutes())}${p(t.getSeconds())}`
  const folder = join(app.getPath('userData'), 'sessions', nama)
  mkdirSync(folder, { recursive: true })
  folderSesi = folder
  fileLog = join(folder, 'log_watch.csv')
  writeFileSync(fileLog, HEADER + '\n')
  console.log('[keputusan] sesi baru, log di:', fileLog)
}

export function getFolderSesi(): string | null {
  return folderSesi
}

function catat(baris: string): void {
  if (!fileLog) return
  appendFile(fileLog, baris + '\n').catch(() => {})
}

// tulis satu atau beberapa baris ke file tambahan di folder sesi (header dibuat sekali)
function tulisFile(nama: string, header: string, baris: string): void {
  if (!folderSesi) return
  const file = join(folderSesi, nama)
  if (!existsSync(file)) writeFileSync(file, header + '\n')
  appendFile(file, baris + '\n').catch(() => {})
}

const angka = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null

// statistik video yang dikirim HP tiap detik (fps, jitter buffer, RTT) -> video_hp.csv
export function catatStatVideo(st: unknown): void {
  if (typeof st !== 'object' || st === null) return
  const o = st as Record<string, unknown>
  const fps = angka(o.fps)
  const jb = angka(o.jbMs)
  const rtt = angka(o.rttMs)
  const f = (n: number | null): string => (n === null ? '' : n.toFixed(1))
  // estimasi latensi video = jitter buffer + RTT/2 (belum termasuk encode, decode, render)
  const est = jb !== null && rtt !== null ? (jb + rtt / 2).toFixed(1) : ''
  tulisFile(
    'video_hp.csv',
    HEADER_VIDEO,
    [new Date().toISOString(), f(fps), f(jb), f(rtt), est].join(',')
  )
}

export function putuskan(h: HasilFrame): void {
  const sekarang = Date.now()

  // rangkaian ASING yang sudah lama tidak ada lanjutannya dianggap putus
  if (beruntun > 0 && sekarang - terakhirAsing > KEDALUWARSA_MS) {
    beruntun = 0
    asingSejak = 0
  }

  const wajah = h.orang.flatMap((o) => o.wajah)
  const dinilai = wajah.filter((f) => f.tajam >= BLUR_MIN)
  const nAsingMentah = wajah.filter((f) => !f.pemilik).length
  const nBuram = wajah.length - dinilai.length
  const asingValid = dinilai.some((f) => !f.pemilik)

  // skor kemiripan (cosine similarity) tiap wajah (untuk evaluasi ulang ambang secara offline)
  if (wajah.length > 0) {
    const w = new Date(sekarang).toISOString()
    tulisFile(
      'wajah_watch.csv',
      HEADER_WAJAH,
      wajah
        .map((f) => [w, f.kemiripan, f.tajam, f.lebar, f.conf, f.pemilik ? 1 : 0].join(','))
        .join('\n')
    )
  }

  if (asingValid) {
    if (beruntun === 0) asingSejak = sekarang
    beruntun++
    terakhirAsing = sekarang
  } else if (dinilai.length > 0 || h.orang.length === 0) {
    // pemilik terbaca jelas, atau tidak ada orang: rangkaian putus
    beruntun = 0
    asingSejak = 0
  }
  // selain itu (hanya wajah buram / wajah tidak terbaca): hitungan ditahan

  let alert = false
  let deteksiKeAlert = ''
  if (beruntun >= KONFIRMASI_N && sekarang - terakhirAlert > JEDA_ALERT_MS) {
    alert = true
    terakhirAlert = sekarang
    deteksiKeAlert = String(sekarang - asingSejak)
    console.log(`[keputusan] ASING terkonfirmasi (${beruntun}x berturut-turut), kirim notifikasi`)
    const tKirim = Date.now()
    void sendAlert(PESAN_ALERT).then((ok) =>
      tulisFile(
        'notifikasi.csv',
        HEADER_NOTIF,
        [new Date(tKirim).toISOString(), ok ? 1 : 0, Date.now() - tKirim].join(',')
      )
    )
  }

  catat(
    [
      new Date(sekarang).toISOString(),
      h.orang.length,
      wajah.length,
      nAsingMentah,
      nBuram,
      asingValid ? 1 : 0,
      beruntun,
      alert ? 1 : 0,
      deteksiKeAlert,
      h.ms?.total ?? ''
    ].join(',')
  )
}

// ======================================================================

// // src/main/keputusan.ts
// // Lapisan keputusan: hasil pengenalan wajah dari Python -> perlu kirim notifikasi ke HP atau tidak
// // Juga mencatat log sesi (wajah, notifikasi, statistik video HP)

// import { app } from 'electron'
// import { existsSync, mkdirSync, writeFileSync } from 'fs'
// import { appendFile } from 'fs/promises'
// import { join } from 'path'
// import { sendAlert } from './server'

// // ===== PARAMETER (catat di Bab 3 / Bab 4) =====
// const KONFIRMASI_N = 1 // ASING harus muncul berturut-turut sebanyak ini sebelum notifikasi
// const BLUR_MIN = 0 // wajah dengan ketajaman di bawah ini tidak dinilai (0 = nonaktif)
// const KEDALUWARSA_MS = 5_000 // rangkaian ASING dianggap putus kalau tidak ada ASING baru selama ini
// const JEDA_ALERT_MS = 10_000 // jeda minimal antar notifikasi
// const PESAN_ALERT = 'Terdapat orang yang bukan pemilik perangkat'
// // ==============================================

// type Wajah = { pemilik: boolean; tajam: number; jarak: number; lebar: number; conf: number }
// type Orang = { wajah: Wajah[] }
// export type HasilFrame = { orang: Orang[]; ms?: { total?: number } }

// const HEADER =
//   'waktu,n_orang,n_wajah,n_asing_mentah,n_buram,asing_valid,beruntun,alert,deteksi_ke_alert_ms,total_ms'
// const HEADER_WAJAH = 'waktu,jarak,tajam,lebar,conf,pemilik'
// const HEADER_NOTIF = 'waktu_kirim,sampai,rtt_ms'
// const HEADER_VIDEO = 'waktu,fps,jitter_buffer_ms,rtt_ms,estimasi_latensi_ms'

// let beruntun = 0
// let asingSejak = 0
// let terakhirAsing = 0
// let terakhirAlert = 0
// let fileLog: string | null = null // log utama sesi yang sedang berjalan
// let folderSesi: string | null = null // folder sesi yang sedang berjalan

// export function resetKeputusan(): void {
//   beruntun = 0
//   asingSejak = 0
//   terakhirAsing = 0
//   terakhirAlert = 0
// }

// // dipanggil tiap Mode Pengawasan dimulai: folder dan file log baru untuk sesi ini
// export function mulaiSesi(): void {
//   resetKeputusan()
//   const t = new Date()
//   const p = (n: number): string => String(n).padStart(2, '0')
//   const nama =
//     `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}` +
//     `_${p(t.getHours())}${p(t.getMinutes())}${p(t.getSeconds())}`
//   const folder = join(app.getPath('userData'), 'sessions', nama)
//   mkdirSync(folder, { recursive: true })
//   folderSesi = folder
//   fileLog = join(folder, 'log_watch.csv')
//   writeFileSync(fileLog, HEADER + '\n')
//   console.log('[keputusan] sesi baru, log di:', fileLog)
// }

// export function getFolderSesi(): string | null {
//   return folderSesi
// }

// function catat(baris: string): void {
//   if (!fileLog) return
//   appendFile(fileLog, baris + '\n').catch(() => {})
// }

// // tulis satu atau beberapa baris ke file tambahan di folder sesi (header dibuat sekali)
// function tulisFile(nama: string, header: string, baris: string): void {
//   if (!folderSesi) return
//   const file = join(folderSesi, nama)
//   if (!existsSync(file)) writeFileSync(file, header + '\n')
//   appendFile(file, baris + '\n').catch(() => {})
// }

// const angka = (v: unknown): number | null =>
//   typeof v === 'number' && Number.isFinite(v) ? v : null

// // statistik video yang dikirim HP tiap detik (fps, jitter buffer, RTT) -> video_hp.csv
// export function catatStatVideo(st: unknown): void {
//   if (typeof st !== 'object' || st === null) return
//   const o = st as Record<string, unknown>
//   const fps = angka(o.fps)
//   const jb = angka(o.jbMs)
//   const rtt = angka(o.rttMs)
//   const f = (n: number | null): string => (n === null ? '' : n.toFixed(1))
//   // estimasi latensi video = jitter buffer + RTT/2 (belum termasuk encode, decode, render)
//   const est = jb !== null && rtt !== null ? (jb + rtt / 2).toFixed(1) : ''
//   tulisFile(
//     'video_hp.csv',
//     HEADER_VIDEO,
//     [new Date().toISOString(), f(fps), f(jb), f(rtt), est].join(',')
//   )
// }

// export function putuskan(h: HasilFrame): void {
//   const sekarang = Date.now()

//   // rangkaian ASING yang sudah lama tidak ada lanjutannya dianggap putus
//   if (beruntun > 0 && sekarang - terakhirAsing > KEDALUWARSA_MS) {
//     beruntun = 0
//     asingSejak = 0
//   }

//   const wajah = h.orang.flatMap((o) => o.wajah)
//   const dinilai = wajah.filter((f) => f.tajam >= BLUR_MIN)
//   const nAsingMentah = wajah.filter((f) => !f.pemilik).length
//   const nBuram = wajah.length - dinilai.length
//   const asingValid = dinilai.some((f) => !f.pemilik)

//   // jarak kemiripan tiap wajah (untuk evaluasi ulang ambang secara offline)
//   if (wajah.length > 0) {
//     const w = new Date(sekarang).toISOString()
//     tulisFile(
//       'wajah_watch.csv',
//       HEADER_WAJAH,
//       wajah
//         .map((f) => [w, f.jarak, f.tajam, f.lebar, f.conf, f.pemilik ? 1 : 0].join(','))
//         .join('\n')
//     )
//   }

//   if (asingValid) {
//     if (beruntun === 0) asingSejak = sekarang
//     beruntun++
//     terakhirAsing = sekarang
//   } else if (dinilai.length > 0 || h.orang.length === 0) {
//     // pemilik terbaca jelas, atau tidak ada orang: rangkaian putus
//     beruntun = 0
//     asingSejak = 0
//   }
//   // selain itu (hanya wajah buram / wajah tidak terbaca): hitungan ditahan

//   let alert = false
//   let deteksiKeAlert = ''
//   if (beruntun >= KONFIRMASI_N && sekarang - terakhirAlert > JEDA_ALERT_MS) {
//     alert = true
//     terakhirAlert = sekarang
//     deteksiKeAlert = String(sekarang - asingSejak)
//     console.log(`[keputusan] ASING terkonfirmasi (${beruntun}x berturut-turut), kirim notifikasi`)
//     const tKirim = Date.now()
//     void sendAlert(PESAN_ALERT).then((ok) =>
//       tulisFile(
//         'notifikasi.csv',
//         HEADER_NOTIF,
//         [new Date(tKirim).toISOString(), ok ? 1 : 0, Date.now() - tKirim].join(',')
//       )
//     )
//   }

//   catat(
//     [
//       new Date(sekarang).toISOString(),
//       h.orang.length,
//       wajah.length,
//       nAsingMentah,
//       nBuram,
//       asingValid ? 1 : 0,
//       beruntun,
//       alert ? 1 : 0,
//       deteksiKeAlert,
//       h.ms?.total ?? ''
//     ].join(',')
//   )
// }