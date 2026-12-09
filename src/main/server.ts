// ini server.ts

import { createServer, type Server as HttpServer, type ServerResponse } from 'http'
import { existsSync, readFileSync, statSync } from 'fs'
import { networkInterfaces } from 'os'
import { extname, join, normalize } from 'path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { Server } from 'socket.io'
import { setAlarm } from './alarm'
import { getKode, pasangkan, resetPairing, tokenValid } from './pairing'

const PORT = 5000

let httpServer: HttpServer | null = null
let io: Server | null = null
let hpSocketId: string | null = null // socket HP yang sudah terautentikasi (1 laptop <-> 1 HP)

// statistik notifikasi (untuk metrik keandalan)
let alertTerkirim = 0
let alertGagal = 0

// penerima statistik video dari HP (dipasang dari ipc.ts)
let tangkapStatVideo: ((st: unknown) => void) | null = null

export function setStatVideoHandler(fn: (st: unknown) => void): void {
  tangkapStatVideo = fn
}

// adapter virtual (VirtualBox, VMware, WSL, Hyper-V, VPN, dll.) dilewati
const NAMA_VIRTUAL =
  /virtual|vmware|vbox|vethernet|wsl|hyper-v|bluetooth|loopback|docker|tailscale|zerotier|vpn/i
const MAC_VIRTUAL = ['0a:00:27', '00:50:56', '00:0c:29', '00:05:69', '00:1c:14', '00:15:5d', '00:1c:42']

// IP laptop di jaringan Wi-Fi/LAN (yang dipakai HP untuk membuka link)
function getLanIp(): string {
  const kandidat: { ip: string; skor: number }[] = []

  for (const [nama, list] of Object.entries(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family !== 'IPv4' || net.internal) continue
      if (net.address.startsWith('169.254.')) continue // tidak dapat IP dari router
      const mac = net.mac.toLowerCase()
      if (NAMA_VIRTUAL.test(nama) || MAC_VIRTUAL.some((p) => mac.startsWith(p))) continue

      let skor = 1
      if (/wi-?fi|wlan|wireless/i.test(nama)) skor = 3
      else if (/ethernet/i.test(nama)) skor = 2
      kandidat.push({ ip: net.address, skor })
    }
  }

  kandidat.sort((a, b) => b.skor - a.skor)
  return kandidat[0]?.ip ?? '127.0.0.1'
}

// ===== halaman HP: hasil build (npm run build:mobile) di out/mobile =====
const FOLDER_MOBILE = join(app.getAppPath(), 'out', 'mobile')

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
}

function sajikanHalamanHp(url: string | undefined, res: ServerResponse): void {
  let jalur: string

  try {
    jalur = decodeURIComponent((url ?? '/').split('?')[0])
  } catch {
    res.writeHead(400)
    res.end()
    return
  }

  // /assets/... = file statis; jalur lain (/ atau /<kode>) = halaman utama HP
  let file = join(FOLDER_MOBILE, 'mobile.html')

  if (jalur.startsWith('/assets/')) {
    const kandidat = normalize(join(FOLDER_MOBILE, jalur))

    if (!kandidat.startsWith(FOLDER_MOBILE) || !existsSync(kandidat) || !statSync(kandidat).isFile()) {
      res.writeHead(404)
      res.end()
      return
    }

    file = kandidat
  }

  if (!existsSync(file)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Halaman HP belum di-build. Jalankan di laptop: npm run build:mobile')
    return
  }

  res.writeHead(200, {
    'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=31536000, immutable'
  })

  res.end(readFileSync(file))
}

// kabari jendela app: status HP berubah (atau kode pairing berganti)
function kirimStatus(): void {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send('device:status', hpSocketId !== null)
  }
}

// kirim notifikasi peringatan ke HP; true kalau HP mengonfirmasi (ack) dalam 3 detik
export function sendAlert(pesan: string): Promise<boolean> {
  return new Promise((resolve) => {
    const sock = hpSocketId ? io?.sockets.sockets.get(hpSocketId) : undefined

    if (!sock) {
      alertGagal++
      console.log('[server] notifikasi gagal: HP tidak tersambung')
      resolve(false)
      return
    }

    const t0 = Date.now()

    sock.timeout(3000).emit('alert', { pesan, waktu: t0 }, (err: unknown, ok?: boolean) => {
      if (err || !ok) {
        alertGagal++
        console.log('[server] notifikasi gagal: HP tidak membalas')
        resolve(false)
        return
      }

      alertTerkirim++
      console.log(`[server] notifikasi sampai di HP (RTT ${Date.now() - t0} ms)`)
      resolve(true)
    })
  })
}

export function getAlertStat(): { terkirim: number; gagal: number } {
  return { terkirim: alertTerkirim, gagal: alertGagal }
}

export function startServer(): void {
  ipcMain.handle('device:status', () => hpSocketId !== null)

  // halaman Pengawasan dibuka/ditutup = sesi baru: token dihapus, kode baru, HP diputus
  ipcMain.handle('pairing:reset', () => {
    console.log('[server] sesi baru: token dihapus, kode diganti')
    resetPairing()
    void setAlarm(false) // sesi lama berakhir: pastikan alarm mati dan volume kembali

    const lama = hpSocketId
    hpSocketId = null

    if (lama) io?.sockets.sockets.get(lama)?.disconnect(true)

    kirimStatus()
  })

  // pesan signaling WebRTC dari app laptop -> diteruskan ke HP
  ipcMain.on('signal:send', (_e, msg: unknown) => {
    if (hpSocketId) io?.sockets.sockets.get(hpSocketId)?.emit('signal', msg)
  })

  httpServer = createServer((req, res) => {
    if (req.url === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }

    sajikanHalamanHp(req.url, res)
  })

  io = new Server(httpServer, { cors: { origin: '*' } })

  io.on('connection', (socket) => {
    console.log('[server] koneksi masuk:', socket.id)

    // HP ini resmi tersambung; HP lama (kalau ada) diputus
    const terima = (): void => {
      const lama = hpSocketId
      hpSocketId = socket.id

      if (lama && lama !== socket.id) io?.sockets.sockets.get(lama)?.disconnect(true)

      kirimStatus()
    }

    socket.on('auth', (token: unknown, ack?: (ok: boolean) => void) => {
      const ok = tokenValid(token)
      console.log(`[server] auth ${ok ? 'berhasil' : 'gagal'}:`, socket.id)

      if (ok) terima()

      ack?.(ok)
    })

    socket.on('pair', (kode: unknown, ack?: (token: string | null) => void) => {
      const token = pasangkan(kode)
      console.log(`[server] pairing ${token ? 'berhasil' : 'gagal'}:`, socket.id)

      if (token) terima()
      else kirimStatus() // kode bisa berganti setelah terlalu banyak salah, segarkan link di laptop

      ack?.(token)
    })

    // tombol alarm di HP -> alarm di laptop (hanya dari HP yang sudah sah)
    socket.on('alarm', async (nyala: unknown, ack?: (ok: boolean) => void) => {
      if (socket.id !== hpSocketId) {
        ack?.(false)
        return
      }

      console.log(`[server] HP meminta alarm ${nyala === true ? 'nyala' : 'mati'}`)
      ack?.(await setAlarm(nyala === true))
    })

    // statistik video dari HP (fps, jitter buffer, RTT) untuk log latensi
    socket.on('statvideo', (st: unknown) => {
      if (socket.id !== hpSocketId) return
      tangkapStatVideo?.(st)
    })

    // pesan signaling WebRTC dari HP -> diteruskan ke app laptop (hanya dari HP yang sudah sah)
    socket.on('signal', (msg: unknown) => {
      if (socket.id !== hpSocketId) return

      for (const win of BrowserWindow.getAllWindows()) {
        win.webContents.send('signal:message', msg)
      }
    })

    socket.on('disconnect', () => {
      console.log('[server] HP terputus:', socket.id)

      if (hpSocketId === socket.id) {
        hpSocketId = null
        kirimStatus()
      }
    })
  })

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] berjalan di http://${getLanIp()}:${PORT}`)
  })
}

export function stopServer(): void {
  io?.close()
  httpServer?.close()
}

export function getServerInfo(): { ip: string; port: number; url: string } {
  const ip = getLanIp()
  return { ip, port: PORT, url: `http://${ip}:${PORT}/${getKode()}` }
}

// ________________________________________________________________

// // server.ts

// import { createServer, type Server as HttpServer } from 'http'
// import { networkInterfaces } from 'os'
// import { BrowserWindow, ipcMain } from 'electron'
// import { Server } from 'socket.io'
// import { setAlarm } from './alarm'
// import { getKode, pasangkan, resetPairing, tokenValid } from './pairing'

// const PORT = 5000

// let httpServer: HttpServer | null = null
// let io: Server | null = null
// let hpSocketId: string | null = null // socket HP yang sudah terautentikasi (1 laptop <-> 1 HP)

// // statistik notifikasi (untuk metrik keandalan)
// let alertTerkirim = 0
// let alertGagal = 0

// // adapter virtual (VirtualBox, VMware, WSL, Hyper-V, VPN, dll.) dilewati
// const NAMA_VIRTUAL =
//   /virtual|vmware|vbox|vethernet|wsl|hyper-v|bluetooth|loopback|docker|tailscale|zerotier|vpn/i
// const MAC_VIRTUAL = ['0a:00:27', '00:50:56', '00:0c:29', '00:05:69', '00:1c:14', '00:15:5d', '00:1c:42']

// // IP laptop di jaringan Wi-Fi/LAN (yang dipakai HP untuk membuka link)
// function getLanIp(): string {
//   const kandidat: { ip: string; skor: number }[] = []

//   for (const [nama, list] of Object.entries(networkInterfaces())) {
//     for (const net of list ?? []) {
//       if (net.family !== 'IPv4' || net.internal) continue
//       if (net.address.startsWith('169.254.')) continue // tidak dapat IP dari router
//       const mac = net.mac.toLowerCase()
//       if (NAMA_VIRTUAL.test(nama) || MAC_VIRTUAL.some((p) => mac.startsWith(p))) continue

//       let skor = 1
//       if (/wi-?fi|wlan|wireless/i.test(nama)) skor = 3
//       else if (/ethernet/i.test(nama)) skor = 2
//       kandidat.push({ ip: net.address, skor })
//     }
//   }

//   kandidat.sort((a, b) => b.skor - a.skor)
//   return kandidat[0]?.ip ?? '127.0.0.1'
// }

// // halaman sementara untuk HP (nanti diganti halaman React di folder mobile/)
// const HALAMAN_HP = `<!doctype html>
// <html lang="id">
// <head>
//   <meta charset="utf-8" />
//   <meta name="viewport" content="width=device-width, initial-scale=1" />
//   <title>Watchout</title>
// </head>
// <body style="font-family: sans-serif; text-align: center; padding: 24px 16px">
//   <h2>Watchout</h2>
//   <p id="status">Perangkat belum tersambung</p>
//   <button id="btn" style="font-size: 18px; padding: 12px 32px">Sambungkan</button>
//   <p id="pesan" style="color: #b00020"></p>
//   <div id="alert"
//     style="display: none; margin: 16px 0; padding: 16px; border-radius: 8px; background: #b00020; color: #fff; font-size: 18px; font-weight: bold"></div>
//   <button id="alarm"
//     style="display: none; margin: 8px 0 16px; font-size: 18px; padding: 12px 32px; border: 0; border-radius: 8px; color: #fff; background: #b00020">Bunyikan alarm</button>
//   <video id="video" autoplay playsinline muted
//     style="display: none; width: 100%; max-width: 640px; background: #000; border-radius: 8px"></video>
//   <script src="/socket.io/socket.io.js"></script>
//   <script>
//     const s = io()
//     const $ = (id) => document.getElementById(id)
//     // kode pairing ada di path link: http://IP:5000/884630
//     const kode = location.pathname.split('/').filter(Boolean)[0] || ''

//     function tersambung() {
//       $('status').textContent = 'Perangkat tersambung ✓'
//       $('btn').style.display = 'none'
//       $('pesan').textContent = ''
//       $('alarm').style.display = 'inline-block'
//     }

//     function pakaiKode() {
//       if (!kode) {
//         $('pesan').textContent = 'Buka link lengkap yang tampil di laptop'
//         return
//       }
//       s.emit('pair', kode, (token) => {
//         if (!token) {
//           $('pesan').textContent = 'Kode salah atau sudah dipakai. Buka link terbaru dari laptop.'
//           return
//         }
//         localStorage.setItem('watchout-token', token)
//         tersambung()
//       })
//     }

//     function sambungkan() {
//       const token = localStorage.getItem('watchout-token')
//       if (!token) return pakaiKode()
//       s.emit('auth', token, (ok) => {
//         if (ok) return tersambung()
//         localStorage.removeItem('watchout-token')
//         pakaiKode()
//       })
//     }

//     // ---- alarm di laptop ----
//     let alarmNyala = false

//     function tampilAlarm() {
//       $('alarm').textContent = alarmNyala ? 'Matikan alarm' : 'Bunyikan alarm'
//       $('alarm').style.background = alarmNyala ? '#555' : '#b00020'
//     }

//     $('alarm').onclick = () => {
//       const mau = !alarmNyala
//       s.emit('alarm', mau, (ok) => {
//         if (!ok) {
//           $('pesan').textContent = 'Gagal mengubah alarm di laptop'
//           return
//         }
//         $('pesan').textContent = ''
//         alarmNyala = mau
//         tampilAlarm()
//       })
//     }

//     // ---- notifikasi peringatan dari laptop ----
//     s.on('alert', (p, ack) => {
//       const jam = new Date(p.waktu).toLocaleTimeString('id-ID')
//       $('alert').textContent = '⚠ ' + p.pesan + ' (' + jam + ')'
//       $('alert').style.display = 'block'
//       if (navigator.vibrate) navigator.vibrate([300, 150, 300])
//       if (typeof ack === 'function') ack(true) // beri tahu laptop bahwa notifikasi sampai
//     })
//     $('alert').onclick = () => {
//       $('alert').style.display = 'none'
//     }

//     // ---- video dari laptop (WebRTC) ----
//     let pc = null
//     let sesiAktif = null
//     let antrean = Promise.resolve()

//     function tutupVideo() {
//       if (pc) {
//         pc.close()
//         pc = null
//       }
//       sesiAktif = null
//       $('video').srcObject = null
//       $('video').style.display = 'none'
//     }

//     async function tangani(m) {
//       if (m.type === 'offer') {
//         tutupVideo()
//         sesiAktif = m.sesi
//         const koneksi = new RTCPeerConnection({ iceServers: [] })
//         pc = koneksi
//         koneksi.ontrack = (e) => {
//           $('video').srcObject = e.streams[0]
//           $('video').style.display = 'block'
//           $('video').play().catch(() => {})
//         }
//         koneksi.onicecandidate = (e) => {
//           if (e.candidate) {
//             s.emit('signal', { type: 'candidate', sesi: m.sesi, candidate: e.candidate.toJSON() })
//           }
//         }
//         await koneksi.setRemoteDescription(m.sdp)
//         const answer = await koneksi.createAnswer()
//         await koneksi.setLocalDescription(answer)
//         s.emit('signal', { type: 'answer', sesi: m.sesi, sdp: { type: answer.type, sdp: answer.sdp } })
//       } else if (m.type === 'candidate') {
//         if (pc && m.sesi === sesiAktif) await pc.addIceCandidate(m.candidate)
//       } else if (m.type === 'stop') {
//         if (m.sesi === sesiAktif) tutupVideo()
//       }
//     }

//     s.on('signal', (m) => {
//       antrean = antrean.then(() => tangani(m)).catch((err) => console.error(err))
//     })

//     $('btn').onclick = sambungkan
//     // kalau HP sudah pernah dipasangkan, sambung otomatis (juga saat koneksi putus-nyambung)
//     s.on('connect', () => {
//       if (localStorage.getItem('watchout-token')) sambungkan()
//     })
//     s.on('disconnect', (alasan) => {
//       tutupVideo()
//       $('alarm').style.display = 'none'
//       alarmNyala = false
//       tampilAlarm()
//       if (alasan === 'io server disconnect') {
//         // sesi pengawasan di laptop berakhir: token dihapus, perlu link baru
//         localStorage.removeItem('watchout-token')
//         $('status').textContent = 'Sesi berakhir. Buka link terbaru dari laptop.'
//         $('btn').style.display = 'none'
//         return
//       }
//       $('status').textContent = 'Terputus dari laptop'
//       $('btn').style.display = ''
//     })
//   </script>
// </body>
// </html>`

// // kabari jendela app: status HP berubah (atau kode pairing berganti)
// function kirimStatus(): void {
//   for (const win of BrowserWindow.getAllWindows()) {
//     win.webContents.send('device:status', hpSocketId !== null)
//   }
// }

// // kirim notifikasi peringatan ke HP; true kalau HP mengonfirmasi (ack) dalam 3 detik
// export function sendAlert(pesan: string): Promise<boolean> {
//   return new Promise((resolve) => {
//     const sock = hpSocketId ? io?.sockets.sockets.get(hpSocketId) : undefined
//     if (!sock) {
//       alertGagal++
//       console.log('[server] notifikasi gagal: HP tidak tersambung')
//       resolve(false)
//       return
//     }
//     const t0 = Date.now()
//     sock.timeout(3000).emit('alert', { pesan, waktu: t0 }, (err: unknown, ok?: boolean) => {
//       if (err || !ok) {
//         alertGagal++
//         console.log('[server] notifikasi gagal: HP tidak membalas')
//         resolve(false)
//         return
//       }
//       alertTerkirim++
//       console.log(`[server] notifikasi sampai di HP (RTT ${Date.now() - t0} ms)`)
//       resolve(true)
//     })
//   })
// }

// export function getAlertStat(): { terkirim: number; gagal: number } {
//   return { terkirim: alertTerkirim, gagal: alertGagal }
// }

// export function startServer(): void {
//   ipcMain.handle('device:status', () => hpSocketId !== null)

//   // halaman Pengawasan dibuka/ditutup = sesi baru: token dihapus, kode baru, HP diputus
//   ipcMain.handle('pairing:reset', () => {
//     console.log('[server] sesi baru: token dihapus, kode diganti')
//     resetPairing()
//     void setAlarm(false) // sesi lama berakhir: pastikan alarm mati dan volume kembali
//     const lama = hpSocketId
//     hpSocketId = null
//     if (lama) io?.sockets.sockets.get(lama)?.disconnect(true)
//     kirimStatus()
//   })

//   // pesan signaling WebRTC dari app laptop -> diteruskan ke HP
//   ipcMain.on('signal:send', (_e, msg: unknown) => {
//     if (hpSocketId) io?.sockets.sockets.get(hpSocketId)?.emit('signal', msg)
//   })

//   httpServer = createServer((req, res) => {
//     if (req.url === '/favicon.ico') {
//       res.writeHead(204)
//       res.end()
//       return
//     }
//     res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
//     res.end(HALAMAN_HP)
//   })

//   io = new Server(httpServer, { cors: { origin: '*' } })
//   io.on('connection', (socket) => {
//     console.log('[server] koneksi masuk:', socket.id)

//     // HP ini resmi tersambung; HP lama (kalau ada) diputus
//     const terima = (): void => {
//       const lama = hpSocketId
//       hpSocketId = socket.id
//       if (lama && lama !== socket.id) io?.sockets.sockets.get(lama)?.disconnect(true)
//       kirimStatus()
//     }

//     socket.on('auth', (token: unknown, ack?: (ok: boolean) => void) => {
//       const ok = tokenValid(token)
//       console.log(`[server] auth ${ok ? 'berhasil' : 'gagal'}:`, socket.id)
//       if (ok) terima()
//       ack?.(ok)
//     })

//     socket.on('pair', (kode: unknown, ack?: (token: string | null) => void) => {
//       const token = pasangkan(kode)
//       console.log(`[server] pairing ${token ? 'berhasil' : 'gagal'}:`, socket.id)
//       if (token) terima()
//       else kirimStatus() // kode bisa berganti setelah terlalu banyak salah, segarkan link di laptop
//       ack?.(token)
//     })

//     // tombol alarm di HP -> alarm di laptop (hanya dari HP yang sudah sah)
//     socket.on('alarm', async (nyala: unknown, ack?: (ok: boolean) => void) => {
//       if (socket.id !== hpSocketId) {
//         ack?.(false)
//         return
//       }
//       console.log(`[server] HP meminta alarm ${nyala === true ? 'nyala' : 'mati'}`)
//       ack?.(await setAlarm(nyala === true))
//     })

//     // pesan signaling WebRTC dari HP -> diteruskan ke app laptop (hanya dari HP yang sudah sah)
//     socket.on('signal', (msg: unknown) => {
//       if (socket.id !== hpSocketId) return
//       for (const win of BrowserWindow.getAllWindows()) {
//         win.webContents.send('signal:message', msg)
//       }
//     })

//     socket.on('disconnect', () => {
//       console.log('[server] HP terputus:', socket.id)
//       if (hpSocketId === socket.id) {
//         hpSocketId = null
//         kirimStatus()
//       }
//     })
//   })

//   httpServer.listen(PORT, '0.0.0.0', () => {
//     console.log(`[server] berjalan di http://${getLanIp()}:${PORT}`)
//   })
// }

// export function stopServer(): void {
//   io?.close()
//   httpServer?.close()
// }

// export function getServerInfo(): { ip: string; port: number; url: string } {
//   const ip = getLanIp()
//   return { ip, port: PORT, url: `http://${ip}:${PORT}/${getKode()}` }
// }

// __________________________________________________________________________

// ini yg lama

// import { createServer, type Server as HttpServer } from 'http'
// import { networkInterfaces } from 'os'
// import { Server } from 'socket.io'

// const PORT = 5000

// let httpServer: HttpServer | null = null
// let io: Server | null = null

// // adapter virtual (VirtualBox, VMware, WSL, Hyper-V, VPN, dll.) dilewati
// const NAMA_VIRTUAL =
//   /virtual|vmware|vbox|vethernet|wsl|hyper-v|bluetooth|loopback|docker|tailscale|zerotier|vpn/i
// const MAC_VIRTUAL = ['0a:00:27', '00:50:56', '00:0c:29', '00:05:69', '00:1c:14', '00:15:5d', '00:1c:42']

// // IP laptop di jaringan Wi-Fi/LAN (yang dipakai HP untuk membuka link)
// function getLanIp(): string {
//   const kandidat: { ip: string; skor: number }[] = []

//   for (const [nama, list] of Object.entries(networkInterfaces())) {
//     for (const net of list ?? []) {
//       if (net.family !== 'IPv4' || net.internal) continue
//       if (net.address.startsWith('169.254.')) continue // tidak dapat IP dari router
//       const mac = net.mac.toLowerCase()
//       if (NAMA_VIRTUAL.test(nama) || MAC_VIRTUAL.some((p) => mac.startsWith(p))) continue

//       let skor = 1
//       if (/wi-?fi|wlan|wireless/i.test(nama)) skor = 3
//       else if (/ethernet/i.test(nama)) skor = 2
//       kandidat.push({ ip: net.address, skor })
//     }
//   }

//   kandidat.sort((a, b) => b.skor - a.skor)
//   return kandidat[0]?.ip ?? '127.0.0.1'
// }

// // halaman sementara untuk HP (nanti diganti halaman React di folder mobile/)
// const HALAMAN_HP = `<!doctype html>
// <html lang="id">
// <head>
//   <meta charset="utf-8" />
//   <meta name="viewport" content="width=device-width, initial-scale=1" />
//   <title>Watchout</title>
// </head>
// <body style="font-family: sans-serif; text-align: center; padding: 48px 16px">
//   <h2>Watchout</h2>
//   <p id="status">Menghubungkan ke laptop...</p>
//   <script src="/socket.io/socket.io.js"></script>
//   <script>
//     const s = io()
//     s.on('connect', () => (document.getElementById('status').textContent = 'Terhubung ke laptop ✓'))
//     s.on('disconnect', () => (document.getElementById('status').textContent = 'Terputus dari laptop'))
//   </script>
// </body>
// </html>`

// export function startServer(): void {
//   httpServer = createServer((_req, res) => {
//     res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
//     res.end(HALAMAN_HP)
//   })

//   io = new Server(httpServer, { cors: { origin: '*' } })
//   io.on('connection', (socket) => {
//     console.log('[server] HP terhubung:', socket.id)
//     socket.on('disconnect', () => console.log('[server] HP terputus:', socket.id))
//   })

//   httpServer.listen(PORT, '0.0.0.0', () => {
//     console.log(`[server] berjalan di http://${getLanIp()}:${PORT}`)
//   })
// }

// export function stopServer(): void {
//   io?.close()
//   httpServer?.close()
// }

// export function getServerInfo(): { ip: string; port: number; url: string } {
//   const ip = getLanIp()
//   return { ip, port: PORT, url: `http://${ip}:${PORT}` }
// }