// ini yg ada fitur nunggu biar python selesai loading dulu sblm bisa dimulai mode pengawasan (biar ga eror krna udh keduluan mulai padahal python masih loading)

import { BrowserWindow, Menu, dialog, ipcMain } from 'electron'
import { writeFile } from 'fs/promises'
import { waitPythonReady } from './python'
import {
  saveEnrollment,
  getPhotos,
  getEmbeddings,
  hasEnrollment,
  resetEnrollment
} from './enrollment'
import { getServerInfo, sendAlert, setStatVideoHandler } from './server'
import { catatStatVideo, mulaiSesi, putuskan, resetKeputusan } from './keputusan'
import { setAlarm } from './alarm'
import { rekamChunk, rekamMulai, rekamSelesai } from './rekaman'

const API = 'http://127.0.0.1:8000'

async function post(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000) // batas 2 menit
  })

  const json = await res.json()
  if (!res.ok) throw new Error(json?.detail ?? `HTTP ${res.status}`)
  return json
}

export function registerIpc(): void {
  // pasang penerima statistik video dari HP
  setStatVideoHandler(catatStatVideo)

  ipcMain.handle('python:ready', async () => {
    const t0 = Date.now()
    const ok = await waitPythonReady()
    console.log(`[ipc] python:ready = ${ok} (${Date.now() - t0} ms)`)
    return ok
  })

  // alamat server di laptop (dibuka dari HP)
  ipcMain.handle('server:info', () => getServerInfo())

  ipcMain.handle('enroll:check-pose', (_e, image: string, target: string) =>
    post('/enroll/check-pose', { image, target })
  )

  ipcMain.handle('enroll:save', async (_e, photos: string[]) => {
    const t0 = Date.now()
    console.log('[ipc] enroll:save mulai, kirim ke Python...')
    const { embeddings } = await post('/enroll/embed', { images: photos })
    console.log(`[ipc] embedding selesai (${Date.now() - t0} ms)`)
    saveEnrollment(photos, embeddings)
    console.log('[ipc] enrollment tersimpan')
    return { ok: true }
  })

  ipcMain.handle('enroll:get', () => ({
    enrolled: hasEnrollment(),
    photos: getPhotos()
  }))

  ipcMain.handle('enroll:reset', () => {
    resetEnrollment()
    return { ok: true }
  })

  // klik kanan foto -> menu "Unduh foto" (dekripsi hanya di main process)
  ipcMain.handle('enroll:photoMenu', (e, index: number) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return

    const menu = Menu.buildFromTemplate([
      {
        label: 'Unduh foto',
        click: async () => {
          const foto = (getPhotos() ?? [])[index]
          if (!foto) return

          const { canceled, filePath } = await dialog.showSaveDialog(win, {
            defaultPath: `face-enrollment-${index + 1}.jpg`,
            filters: [{ name: 'JPEG', extensions: ['jpg'] }]
          })

          if (canceled || !filePath) return

          const base64 = foto.replace(/^data:image\/\w+;base64,/, '')
          await writeFile(filePath, Buffer.from(base64, 'base64'))
        }
      }
    ])

    menu.popup({ window: win })
  })

  // ===== Mode Pengawasan: renderer -> main -> Python -> main -> HP =====

  // dekripsi embedding pemilik di main process, kirim sekali ke Python (disimpan di memori Python)
  ipcMain.handle('watch:start', async () => {
    const embeddings = getEmbeddings()
    if (!embeddings) throw new Error('Face enrollment belum dilakukan')

    // Python butuh beberapa detik untuk menyala; tunggu dulu supaya tidak "fetch failed"
    if (!(await waitPythonReady())) {
      throw new Error('Python belum siap, coba lagi sebentar')
    }

    const t0 = Date.now()
    await post('/watch/start', { embeddings })
    mulaiSesi()
    console.log(`[ipc] watch:start selesai (${Date.now() - t0} ms)`)
    return { ok: true }
  })

  // hasil pengenalan dari Python diteruskan ke lapisan keputusan (notifikasi ke HP) di main process
  ipcMain.handle('watch:frame', async (_e, image: string) => {
    const hasil = await post('/watch/frame', { image })
    putuskan(hasil)
    return hasil
  })

  ipcMain.handle('watch:person', (_e, image: string) => post('/watch/person', { image }))

  ipcMain.handle('watch:stop', async () => {
    resetKeputusan()
    await setAlarm(false) // alarm ikut mati dan volume dikembalikan saat pengawasan dihentikan
    await post('/watch/stop', {})
    return { ok: true }
  })

  // rekaman webcam per sesi (potongan dikirim renderer, ditulis ke folder sesi)
  ipcMain.handle('rekam:mulai', () => rekamMulai())

  ipcMain.handle('rekam:chunk', (_e, data: ArrayBuffer) => {
    rekamChunk(data)
  })

  ipcMain.handle('rekam:selesai', () => {
    rekamSelesai()
  })
  // SEMENTARA: tombol tes notifikasi ke HP
  ipcMain.handle('alert:test', () => sendAlert('Tes notifikasi'))
}

// _________________________________________________________________________

// import { BrowserWindow, Menu, dialog, ipcMain } from 'electron'
// import { writeFile } from 'fs/promises'
// import { waitPythonReady } from './python'
// import {
//   saveEnrollment,
//   getPhotos,
//   getEmbeddings,
//   hasEnrollment,
//   resetEnrollment
// } from './enrollment'
// import { getServerInfo } from './server'

// const API = 'http://127.0.0.1:8000'

// async function post(path: string, body: unknown) {
//   const res = await fetch(`${API}${path}`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(body),
//     signal: AbortSignal.timeout(120_000) // batas 2 menit
//   })
//   const json = await res.json()
//   if (!res.ok) throw new Error(json?.detail ?? `HTTP ${res.status}`)
//   return json
// }

// export function registerIpc(): void {
//   ipcMain.handle('python:ready', async () => {
//     const t0 = Date.now()
//     const ok = await waitPythonReady()
//     console.log(`[ipc] python:ready = ${ok} (${Date.now() - t0} ms)`)
//     return ok
//   })

//   // alamat server di laptop (dibuka dari HP)
//   ipcMain.handle('server:info', () => getServerInfo())

//   ipcMain.handle('enroll:check-pose', (_e, image: string, target: string) =>
//     post('/enroll/check-pose', { image, target })
//   )

//   ipcMain.handle('enroll:save', async (_e, photos: string[]) => {
//     const t0 = Date.now()
//     console.log('[ipc] enroll:save mulai, kirim ke Python...')
//     const { embeddings } = await post('/enroll/embed', { images: photos })
//     console.log(`[ipc] embedding selesai (${Date.now() - t0} ms)`)
//     saveEnrollment(photos, embeddings)
//     console.log('[ipc] enrollment tersimpan')
//     return { ok: true }
//   })

//   ipcMain.handle('enroll:get', () => ({ enrolled: hasEnrollment(), photos: getPhotos() }))

//   ipcMain.handle('enroll:reset', () => {
//     resetEnrollment()
//     return { ok: true }
//   })

//   // klik kanan foto -> menu "Unduh foto" (dekripsi hanya di main process)
//   ipcMain.handle('enroll:photoMenu', (e, index: number) => {
//     const win = BrowserWindow.fromWebContents(e.sender)
//     if (!win) return

//     const menu = Menu.buildFromTemplate([
//       {
//         label: 'Unduh foto',
//         click: async () => {
//           const foto = (getPhotos() ?? [])[index]
//           if (!foto) return
//           const { canceled, filePath } = await dialog.showSaveDialog(win, {
//             defaultPath: `face-enrollment-${index + 1}.jpg`,
//             filters: [{ name: 'JPEG', extensions: ['jpg'] }]
//           })
//           if (canceled || !filePath) return
//           const base64 = foto.replace(/^data:image\/\w+;base64,/, '')
//           await writeFile(filePath, Buffer.from(base64, 'base64'))
//         }
//       }
//     ])
//     menu.popup({ window: win })
//   })

//   // ===== Mode Pengawasan: renderer -> main -> Python =====

//   // dekripsi embedding pemilik di main process, kirim sekali ke Python (disimpan di memori Python)
//   ipcMain.handle('watch:start', async () => {
//     const embeddings = getEmbeddings()
//     if (!embeddings) throw new Error('Face enrollment belum dilakukan')
//     const t0 = Date.now()
//     await post('/watch/start', { embeddings })
//     console.log(`[ipc] watch:start selesai (${Date.now() - t0} ms)`)
//     return { ok: true }
//   })

//   ipcMain.handle('watch:frame', (_e, image: string) => post('/watch/frame', { image }))

//     ipcMain.handle('watch:person', (_e, image: string) => post('/watch/person', { image }))

//   ipcMain.handle('watch:stop', async () => {
//     await post('/watch/stop', {})
//     return { ok: true }
//   })
// }

// _____________________________________________________________________________________

// yg lama

// import { ipcMain } from 'electron'
// import { waitPythonReady } from './python'
// import { saveEnrollment, getPhotos, hasEnrollment, resetEnrollment } from './enrollment'

// const API = 'http://127.0.0.1:8000'

// async function post(path: string, body: unknown) {
//   const res = await fetch(`${API}${path}`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(body)
//   })
//   const json = await res.json()
//   if (!res.ok) throw new Error(json?.detail ?? `HTTP ${res.status}`)
//   return json
// }

// export function registerIpc(): void {
//   ipcMain.handle('python:ready', () => waitPythonReady())

//   ipcMain.handle('enroll:check-pose', (_e, image: string, target: string) =>
//     post('/enroll/check-pose', { image, target })
//   )

//   ipcMain.handle('enroll:save', async (_e, photos: string[]) => {
//     const { embeddings } = await post('/enroll/embed', { images: photos })
//     saveEnrollment(photos, embeddings)
//     return { ok: true }
//   })

//   ipcMain.handle('enroll:get', () => ({ enrolled: hasEnrollment(), photos: getPhotos() }))

//   ipcMain.handle('enroll:reset', () => {
//     resetEnrollment()
//     return { ok: true }
//   })
// }
