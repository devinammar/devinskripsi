// =========================================================
// ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
// =========================================================

// import { useEffect, useState } from 'react'

// export type WatchHasil = Awaited<ReturnType<Window['api']['watchFrame']>> & {
//   frameW: number // ukuran frame yang dikirim ke Python
//   frameH: number
// }

// // kotak wajah yang digambar di layar (koordinat dalam frame yang dikirim)
// export type KotakWajah = {
//   box: [number, number, number, number]
//   pemilik: boolean
//   kemiripan: number // cosine similarity ke embedding pemilik (makin tinggi = makin mirip)
//   jauh: boolean // true = wajah terlalu jauh (dilewati)
//   lebar: number
// }
// export type WatchTampil = {
//   frameW: number
//   frameH: number
//   kotak: KotakWajah[]
//   orang: number[][] // kotak tiap orang dari YOLO
// }

// // wajah yang dilacak: posisinya relatif terhadap kotak orangnya
// type Track = {
//   p: number[]
//   rel: number[]
//   pemilik: boolean
//   kemiripan: number
//   jauh: boolean
//   lebar: number
// }

// const LEBAR = 640 // lebar maksimum frame yang dikirim ke Python

// /**
//  * Merekam stream webcam ke folder sesi (lewat main process), potongan tiap 1 detik.
//  * Mengembalikan fungsi untuk menghentikan rekaman.
//  */
// async function mulaiRekam(stream: MediaStream): Promise<() => void> {
//   const ok = await window.api.rekamMulai()
//   if (!ok) throw new Error('folder sesi belum ada')

//   const tipe = ['video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t))
//   const rec = new MediaRecorder(stream, { mimeType: tipe, videoBitsPerSecond: 2_000_000 })

//   // potongan dikirim berurutan supaya urutan di file tidak tertukar
//   let antrean: Promise<unknown> = Promise.resolve()
//   rec.ondataavailable = (e) => {
//     if (e.data.size === 0) return
//     antrean = antrean
//       .then(async () => window.api.rekamChunk(await e.data.arrayBuffer()))
//       .catch(() => {})
//   }
//   rec.onstop = () => {
//     antrean = antrean.then(() => window.api.rekamSelesai()).catch(() => {})
//   }
//   rec.start(1000)

//   return () => {
//     if (rec.state !== 'inactive') rec.stop()
//   }
// }

// /**
//  * Selama `stream` tidak null, ada dua jalur yang jalan bersamaan:
//  * - jalur lambat : pipeline penuh (YOLO -> MTCNN -> ArcFace) -> `hasil` (PEMILIK / ASING)
//  * - jalur cepat  : YOLO saja, melacak posisi orang -> `tampil` (kotak yang mengikuti gerakan)
//  * Di tiap jalur hanya ada satu frame yang sedang diproses, jadi frame yang menumpuk terbuang.
//  * Selain itu webcam direkam ke folder sesi selama pengawasan berjalan.
//  */
// export function useWatch(stream: MediaStream | null) {
//   const [hasil, setHasil] = useState<WatchHasil | null>(null)
//   const [tampil, setTampil] = useState<WatchTampil | null>(null)
//   const [siap, setSiap] = useState(false)
//   const [error, setError] = useState<string | null>(null)

//   // reset hasil lama tiap kali sesi dimulai/dihentikan
//   const [prevStream, setPrevStream] = useState(stream)
//   if (prevStream !== stream) {
//     setPrevStream(stream)
//     setHasil(null)
//     setTampil(null)
//     setSiap(false)
//     setError(null)
//   }

//   useEffect(() => {
//     if (!stream) return
//     let jalan = true
//     let tracks: Track[] = []
//     let hentikanRekam: (() => void) | null = null

//     const video = document.createElement('video')
//     video.muted = true
//     video.playsInline = true
//     video.srcObject = stream
//     const canvas = document.createElement('canvas')

//     const ambilFrame = (): { url: string; w: number; h: number } | null => {
//       const w0 = video.videoWidth
//       const h0 = video.videoHeight
//       if (!w0 || !h0) return null
//       const k = Math.min(1, LEBAR / w0)
//       canvas.width = Math.round(w0 * k)
//       canvas.height = Math.round(h0 * k)
//       const ctx = canvas.getContext('2d')
//       if (!ctx) return null
//       ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
//       return { url: canvas.toDataURL('image/jpeg', 0.85), w: canvas.width, h: canvas.height }
//     }

//     const tidur = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

//     // jalur lambat: siapa orangnya
//     const loopLambat = async (): Promise<void> => {
//       while (jalan) {
//         const f = ambilFrame()
//         if (f) {
//           const h = await window.api.watchFrame(f.url)
//           if (!jalan) break
//           setHasil({ ...h, frameW: f.w, frameH: f.h })

//           // simpan posisi tiap wajah relatif terhadap kotak orangnya, untuk dipakai jalur cepat
//           const baru: Track[] = []
//           for (const o of h.orang) {
//             const [px, py, pw, ph] = o.box
//             if (pw <= 0 || ph <= 0) continue
//             const relatif = (b: number[]): number[] => [
//               (b[0] - px) / pw,
//               (b[1] - py) / ph,
//               b[2] / pw,
//               b[3] / ph
//             ]
//             for (const w of o.wajah) {
//               baru.push({
//                 p: o.box,
//                 rel: relatif(w.box),
//                 pemilik: w.pemilik,
//                 kemiripan: w.kemiripan,
//                 jauh: false,
//                 lebar: w.lebar
//               })
//             }
//             for (const j of o.jauh) {
//               baru.push({
//                 p: o.box,
//                 rel: relatif(j.box),
//                 pemilik: false,
//                 kemiripan: 0,
//                 jauh: true,
//                 lebar: j.lebar
//               })
//             }
//           }
//           tracks = baru
//         }
//         await tidur(0)
//       }
//     }

//     // jalur cepat: di mana orangnya sekarang
//     const loopCepat = async (): Promise<void> => {
//       while (jalan) {
//         const f = ambilFrame()
//         if (f) {
//           const { orang } = await window.api.watchPerson(f.url)
//           if (!jalan) break

//           const kotak: KotakWajah[] = []
//           const lanjut: Track[] = []
//           for (const t of tracks) {
//             // orang terdekat dari posisi terakhir track ini
//             const tcx = t.p[0] + t.p[2] / 2
//             const tcy = t.p[1] + t.p[3] / 2
//             let terbaik = -1
//             let jarakTerbaik = Infinity
//             orang.forEach((o, i) => {
//               const d = Math.hypot(o.box[0] + o.box[2] / 2 - tcx, o.box[1] + o.box[3] / 2 - tcy)
//               if (d < jarakTerbaik) {
//                 jarakTerbaik = d
//                 terbaik = i
//               }
//             })
//             if (terbaik < 0 || jarakTerbaik > Math.max(t.p[2], t.p[3])) continue // orangnya sudah hilang
//             const p = orang[terbaik].box
//             lanjut.push({ ...t, p })
//             kotak.push({
//               box: [
//                 p[0] + t.rel[0] * p[2],
//                 p[1] + t.rel[1] * p[3],
//                 t.rel[2] * p[2],
//                 t.rel[3] * p[3]
//               ],
//               pemilik: t.pemilik,
//               kemiripan: t.kemiripan,
//               jauh: t.jauh,
//               lebar: t.lebar
//             })
//           }
//           tracks = lanjut
//           setTampil({ frameW: f.w, frameH: f.h, kotak, orang: orang.map((o) => o.box) })
//         }
//         await tidur(0)
//       }
//     }

//     const mulai = async (): Promise<void> => {
//       try {
//         await video.play()
//         await window.api.watchStart()
//         if (!jalan) return

//         // rekaman webcam ke folder sesi (kalau gagal, pengawasan tetap jalan)
//         try {
//           const berhenti = await mulaiRekam(stream)
//           if (jalan) hentikanRekam = berhenti
//           else berhenti()
//         } catch (e) {
//           console.error('[rekam] gagal mulai:', e)
//         }
//         if (!jalan) return

//         setSiap(true)
//         await Promise.all([loopLambat(), loopCepat()])
//       } catch (e) {
//         if (jalan) {
//           const pesan = e instanceof Error ? e.message : String(e)
//           setError(pesan.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))
//         }
//       }
//     }
//     void mulai()

//     return () => {
//       jalan = false
//       hentikanRekam?.()
//       video.pause()
//       video.srcObject = null
//       window.api.watchStop().catch(() => {})
//     }
//   }, [stream])

//   return { hasil, tampil, siap, error }
// }

// ==================================================================================

// ga harus nunggu, yolo bakal otomatis ngikutin geraknya (memperbarui)

import { useEffect, useState } from 'react'

export type WatchHasil = Awaited<ReturnType<Window['api']['watchFrame']>> & {
  frameW: number // ukuran frame yang dikirim ke Python
  frameH: number
}

// kotak wajah yang digambar di layar (koordinat dalam frame yang dikirim)
export type KotakWajah = {
  box: [number, number, number, number]
  pemilik: boolean
  jarak: number
  jauh: boolean // true = wajah terlalu jauh (dilewati)
  lebar: number
}
export type WatchTampil = {
  frameW: number
  frameH: number
  kotak: KotakWajah[]
  orang: number[][] // kotak tiap orang dari YOLO
}

// wajah yang dilacak: posisinya relatif terhadap kotak orangnya
type Track = {
  p: number[]
  rel: number[]
  pemilik: boolean
  jarak: number
  jauh: boolean
  lebar: number
}

const LEBAR = 640 // lebar maksimum frame yang dikirim ke Python

/**
 * Merekam stream webcam ke folder sesi (lewat main process), potongan tiap 1 detik.
 * Mengembalikan fungsi untuk menghentikan rekaman.
 */
async function mulaiRekam(stream: MediaStream): Promise<() => void> {
  const ok = await window.api.rekamMulai()
  if (!ok) throw new Error('folder sesi belum ada')

  const tipe = ['video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t))
  const rec = new MediaRecorder(stream, { mimeType: tipe, videoBitsPerSecond: 2_000_000 })

  // potongan dikirim berurutan supaya urutan di file tidak tertukar
  let antrean: Promise<unknown> = Promise.resolve()
  rec.ondataavailable = (e) => {
    if (e.data.size === 0) return
    antrean = antrean
      .then(async () => window.api.rekamChunk(await e.data.arrayBuffer()))
      .catch(() => {})
  }
  rec.onstop = () => {
    antrean = antrean.then(() => window.api.rekamSelesai()).catch(() => {})
  }
  rec.start(1000)

  return () => {
    if (rec.state !== 'inactive') rec.stop()
  }
}

/**
 * Selama `stream` tidak null, ada dua jalur yang jalan bersamaan:
 * - jalur lambat : pipeline penuh (YOLO -> MTCNN -> ArcFace) -> `hasil` (PEMILIK / ASING)
 * - jalur cepat  : YOLO saja, melacak posisi orang -> `tampil` (kotak yang mengikuti gerakan)
 * Di tiap jalur hanya ada satu frame yang sedang diproses, jadi frame yang menumpuk terbuang.
 * Selain itu webcam direkam ke folder sesi selama pengawasan berjalan.
 */
export function useWatch(stream: MediaStream | null) {
  const [hasil, setHasil] = useState<WatchHasil | null>(null)
  const [tampil, setTampil] = useState<WatchTampil | null>(null)
  const [siap, setSiap] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // reset hasil lama tiap kali sesi dimulai/dihentikan
  const [prevStream, setPrevStream] = useState(stream)
  if (prevStream !== stream) {
    setPrevStream(stream)
    setHasil(null)
    setTampil(null)
    setSiap(false)
    setError(null)
  }

  useEffect(() => {
    if (!stream) return
    let jalan = true
    let tracks: Track[] = []
    let hentikanRekam: (() => void) | null = null

    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    const canvas = document.createElement('canvas')

    const ambilFrame = (): { url: string; w: number; h: number } | null => {
      const w0 = video.videoWidth
      const h0 = video.videoHeight
      if (!w0 || !h0) return null
      const k = Math.min(1, LEBAR / w0)
      canvas.width = Math.round(w0 * k)
      canvas.height = Math.round(h0 * k)
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      return { url: canvas.toDataURL('image/jpeg', 0.85), w: canvas.width, h: canvas.height }
    }

    const tidur = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

    // jalur lambat: siapa orangnya
    const loopLambat = async (): Promise<void> => {
      while (jalan) {
        const f = ambilFrame()
        if (f) {
          const h = await window.api.watchFrame(f.url)
          if (!jalan) break
          setHasil({ ...h, frameW: f.w, frameH: f.h })

          // simpan posisi tiap wajah relatif terhadap kotak orangnya, untuk dipakai jalur cepat
          const baru: Track[] = []
          for (const o of h.orang) {
            const [px, py, pw, ph] = o.box
            if (pw <= 0 || ph <= 0) continue
            const relatif = (b: number[]): number[] => [
              (b[0] - px) / pw,
              (b[1] - py) / ph,
              b[2] / pw,
              b[3] / ph
            ]
            for (const w of o.wajah) {
              baru.push({
                p: o.box,
                rel: relatif(w.box),
                pemilik: w.pemilik,
                jarak: w.jarak,
                jauh: false,
                lebar: w.lebar
              })
            }
            for (const j of o.jauh) {
              baru.push({
                p: o.box,
                rel: relatif(j.box),
                pemilik: false,
                jarak: 0,
                jauh: true,
                lebar: j.lebar
              })
            }
          }
          tracks = baru
        }
        await tidur(0)
      }
    }

    // jalur cepat: di mana orangnya sekarang
    const loopCepat = async (): Promise<void> => {
      while (jalan) {
        const f = ambilFrame()
        if (f) {
          const { orang } = await window.api.watchPerson(f.url)
          if (!jalan) break

          const kotak: KotakWajah[] = []
          const lanjut: Track[] = []
          for (const t of tracks) {
            // orang terdekat dari posisi terakhir track ini
            const tcx = t.p[0] + t.p[2] / 2
            const tcy = t.p[1] + t.p[3] / 2
            let terbaik = -1
            let jarakTerbaik = Infinity
            orang.forEach((o, i) => {
              const d = Math.hypot(o.box[0] + o.box[2] / 2 - tcx, o.box[1] + o.box[3] / 2 - tcy)
              if (d < jarakTerbaik) {
                jarakTerbaik = d
                terbaik = i
              }
            })
            if (terbaik < 0 || jarakTerbaik > Math.max(t.p[2], t.p[3])) continue // orangnya sudah hilang
            const p = orang[terbaik].box
            lanjut.push({ ...t, p })
            kotak.push({
              box: [
                p[0] + t.rel[0] * p[2],
                p[1] + t.rel[1] * p[3],
                t.rel[2] * p[2],
                t.rel[3] * p[3]
              ],
              pemilik: t.pemilik,
              jarak: t.jarak,
              jauh: t.jauh,
              lebar: t.lebar
            })
          }
          tracks = lanjut
          setTampil({ frameW: f.w, frameH: f.h, kotak, orang: orang.map((o) => o.box) })
        }
        await tidur(0)
      }
    }

    const mulai = async (): Promise<void> => {
      try {
        await video.play()
        await window.api.watchStart()
        if (!jalan) return

        // rekaman webcam ke folder sesi (kalau gagal, pengawasan tetap jalan)
        try {
          const berhenti = await mulaiRekam(stream)
          if (jalan) hentikanRekam = berhenti
          else berhenti()
        } catch (e) {
          console.error('[rekam] gagal mulai:', e)
        }
        if (!jalan) return

        setSiap(true)
        await Promise.all([loopLambat(), loopCepat()])
      } catch (e) {
        if (jalan) {
          const pesan = e instanceof Error ? e.message : String(e)
          setError(pesan.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))
        }
      }
    }
    void mulai()

    return () => {
      jalan = false
      hentikanRekam?.()
      video.pause()
      video.srcObject = null
      window.api.watchStop().catch(() => {})
    }
  }, [stream])

  return { hasil, tampil, siap, error }
}

// _______________________________________________________________________________________

// nunggu ampe deteksi nya selesai baru yolo-nya berpindah mengikuti gerakan (memperbarui)

// import { useEffect, useState } from 'react'

// export type WatchHasil = Awaited<
//   ReturnType<Window['api']['watchFrame']>
// > & {
//   frameW: number
//   frameH: number
// }

// export type KotakWajah = {
//   box: [number, number, number, number]
//   pemilik: boolean
//   jarak: number
//   jauh: boolean
//   lebar: number
// }

// export type WatchTampil = {
//   frameW: number
//   frameH: number
//   kotak: KotakWajah[]
//   orang: number[][]
// }

// type WatchState = {
//   stream: MediaStream | null
//   hasil: WatchHasil | null
//   tampil: WatchTampil | null
//   siap: boolean
//   error: string | null
// }

// const LEBAR = 640

// export function useWatch(stream: MediaStream | null) {
//   const [state, setState] = useState<WatchState>({
//     stream: null,
//     hasil: null,
//     tampil: null,
//     siap: false,
//     error: null
//   })

//   // Jika stream berubah, tampilkan state kosong untuk stream baru.
//   // Tidak memanggil setState secara langsung di dalam effect.
//   const stateSaatIni: WatchState =
//     state.stream === stream
//       ? state
//       : {
//           stream,
//           hasil: null,
//           tampil: null,
//           siap: false,
//           error: null
//         }

//   useEffect(() => {
//     if (!stream) return

//     let jalan = true

//     const video = document.createElement('video')
//     video.muted = true
//     video.playsInline = true
//     video.srcObject = stream

//     const canvas = document.createElement('canvas')
//     const ctx = canvas.getContext('2d')

//     const tidur = (ms: number): Promise<void> =>
//       new Promise((resolve) => setTimeout(resolve, ms))

//     const ubahState = (perubahan: Partial<WatchState>) => {
//       if (!jalan) return

//       setState((sebelumnya) => ({
//         ...sebelumnya,
//         stream,
//         ...perubahan
//       }))
//     }

//     const ambilFrame = (): {
//       url: string
//       w: number
//       h: number
//     } | null => {
//       if (!ctx || !video.videoWidth || !video.videoHeight) {
//         return null
//       }

//       const w0 = video.videoWidth
//       const h0 = video.videoHeight
//       const skala = Math.min(1, LEBAR / w0)

//       const w = Math.round(w0 * skala)
//       const h = Math.round(h0 * skala)

//       canvas.width = w
//       canvas.height = h

//       ctx.drawImage(video, 0, 0, w, h)

//       return {
//         url: canvas.toDataURL('image/jpeg', 0.85),
//         w,
//         h
//       }
//     }

//     const loopPemrosesan = async (): Promise<void> => {
//       while (jalan) {
//         const frame = ambilFrame()

//         if (!frame) {
//           await tidur(30)
//           continue
//         }

//         // Satu pemanggilan untuk satu frame:
//         // YOLO -> MTCNN -> ArcFace.
//         const h = await window.api.watchFrame(frame.url)

//         if (!jalan) break

//         const hasilLengkap: WatchHasil = {
//           ...h,
//           frameW: frame.w,
//           frameH: frame.h
//         }

//         const kotak: KotakWajah[] = []

//         for (const o of h.orang) {
//           for (const w of o.wajah) {
//             kotak.push({
//               box: w.box as [number, number, number, number],
//               pemilik: w.pemilik,
//               jarak: w.jarak,
//               jauh: false,
//               lebar: w.lebar
//             })
//           }

//           for (const j of o.jauh) {
//             kotak.push({
//               box: j.box as [number, number, number, number],
//               pemilik: false,
//               jarak: 0,
//               jauh: true,
//               lebar: j.lebar
//             })
//           }
//         }

//         const orang = h.orang.map((o) => o.box)

//         ubahState({
//           hasil: hasilLengkap,
//           tampil: {
//             frameW: frame.w,
//             frameH: frame.h,
//             kotak,
//             orang
//           }
//         })

//         await tidur(0)
//       }
//     }

//     const mulai = async (): Promise<void> => {
//       try {
//         await video.play()
//         await window.api.watchStart()

//         if (!jalan) return

//         ubahState({ siap: true })

//         await loopPemrosesan()
//       } catch (e) {
//         if (jalan) {
//           const pesan =
//             e instanceof Error ? e.message : String(e)

//           ubahState({
//             error: pesan.replace(
//               /^Error invoking remote method '[^']+': (Error: )?/,
//               ''
//             )
//           })
//         }
//       }
//     }

//     void mulai()

//     return () => {
//       jalan = false

//       video.pause()
//       video.srcObject = null

//       window.api.watchStop().catch(() => {})
//     }
//   }, [stream])

//   return {
//     hasil: stateSaatIni.hasil,
//     tampil: stateSaatIni.tampil,
//     siap: stateSaatIni.siap,
//     error: stateSaatIni.error
//   }
// }

// _______________________________________________________________________
