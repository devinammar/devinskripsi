// =========================================================
// ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
// =========================================================

import { useEffect, useRef, useState } from 'react'
import type { WatchTampil } from '../../hooks/useWatch'

const TAMPILKAN_KOTAK_ORANG = true // kotak kuning tipis di tiap orang (seperti "person" di ngoprek)

type Layar = { left: number; top: number; width: number; height: number }

/** Kotak di area kamera: hijau = pemilik, merah = bukan pemilik, oranye = wajah terlalu jauh, kuning = orang. */
export function WatchOverlay({ tampil }: { tampil: WatchTampil | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ukuran, setUkuran] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      setUkuran({ w: e.contentRect.width, h: e.contentRect.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  let orang: Layar[] = []
  let wajah: (Layar & { pemilik: boolean; kemiripan: number; jauh: boolean; lebar: number })[] = []

  if (tampil && ukuran.w > 0 && ukuran.h > 0) {
    // video memakai object-cover: diperbesar sampai menutup penuh lalu terpotong di tengah
    const k = Math.max(ukuran.w / tampil.frameW, ukuran.h / tampil.frameH)
    const ox = (ukuran.w - tampil.frameW * k) / 2
    const oy = (ukuran.h - tampil.frameH * k) / 2
    const peta = (b: number[]): Layar => ({
      left: ox + b[0] * k,
      top: oy + b[1] * k,
      width: b[2] * k,
      height: b[3] * k
    })
    orang = tampil.orang.map(peta)
    wajah = tampil.kotak.map((f) => ({
      ...peta(f.box),
      pemilik: f.pemilik,
      kemiripan: f.kemiripan,
      jauh: f.jauh,
      lebar: f.lebar
    }))
  }

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0">
      {TAMPILKAN_KOTAK_ORANG &&
        orang.map((b, i) => (
          <div
            key={`o${i}`}
            className="absolute border-2 border-yellow-400 transition-[left,top,width,height] duration-150 ease-linear"
            style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
          />
        ))}

      {wajah.map((b, i) => {
        const warna = b.jauh
          ? { garis: 'border-blue-500', label: 'bg-blue-600' }
          : b.pemilik
            ? { garis: 'border-green-500', label: 'bg-green-600' }
            : { garis: 'border-red-500', label: 'bg-red-600' }
        const teks = b.jauh
          ? `WAJAH TERLALU JAUH (${b.lebar}px)`
          : `${b.pemilik ? 'PEMILIK' : 'BUKAN PEMILIK'} (${b.kemiripan.toFixed(2)})`
        return (
          <div
            key={`w${i}`}
            className={`absolute border-4 transition-[left,top,width,height] duration-150 ease-linear ${warna.garis}`}
            style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
          >
            <span
              className={`absolute left-0 whitespace-nowrap px-2 py-0.5 text-lg font-bold text-white ${warna.label} ${
                b.top < 36 ? 'top-0' : 'bottom-full'
              }`}
            >
              {teks}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ===============================================================================

// import { useEffect, useRef, useState } from 'react'
// import type { WatchTampil } from '../../hooks/useWatch'

// const TAMPILKAN_KOTAK_ORANG = true // kotak kuning tipis di tiap orang (seperti "person" di ngoprek)

// type Layar = { left: number; top: number; width: number; height: number }

// /** Kotak di area kamera: hijau = pemilik, merah = bukan pemilik, oranye = wajah terlalu jauh, kuning = orang. */
// export function WatchOverlay({ tampil }: { tampil: WatchTampil | null }) {
//   const ref = useRef<HTMLDivElement>(null)
//   const [ukuran, setUkuran] = useState({ w: 0, h: 0 })

//   useEffect(() => {
//     const el = ref.current
//     if (!el) return
//     const ro = new ResizeObserver(([e]) => {
//       setUkuran({ w: e.contentRect.width, h: e.contentRect.height })
//     })
//     ro.observe(el)
//     return () => ro.disconnect()
//   }, [])

//   let orang: Layar[] = []
//   let wajah: (Layar & { pemilik: boolean; jarak: number; jauh: boolean; lebar: number })[] = []

//   if (tampil && ukuran.w > 0 && ukuran.h > 0) {
//     // video memakai object-cover: diperbesar sampai menutup penuh lalu terpotong di tengah
//     const k = Math.max(ukuran.w / tampil.frameW, ukuran.h / tampil.frameH)
//     const ox = (ukuran.w - tampil.frameW * k) / 2
//     const oy = (ukuran.h - tampil.frameH * k) / 2
//     const peta = (b: number[]): Layar => ({
//       left: ox + b[0] * k,
//       top: oy + b[1] * k,
//       width: b[2] * k,
//       height: b[3] * k
//     })
//     orang = tampil.orang.map(peta)
//     wajah = tampil.kotak.map((f) => ({
//       ...peta(f.box),
//       pemilik: f.pemilik,
//       jarak: f.jarak,
//       jauh: f.jauh,
//       lebar: f.lebar
//     }))
//   }

//   return (
//     <div ref={ref} className="pointer-events-none absolute inset-0">
//       {TAMPILKAN_KOTAK_ORANG &&
//         orang.map((b, i) => (
//           <div
//             key={`o${i}`}
//             className="absolute border-2 border-yellow-400 transition-[left,top,width,height] duration-150 ease-linear"
//             style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
//           />
//         ))}

//       {wajah.map((b, i) => {
//         const warna = b.jauh
//           ? { garis: 'border-blue-500', label: 'bg-blue-600' }
//           : b.pemilik
//             ? { garis: 'border-green-500', label: 'bg-green-600' }
//             : { garis: 'border-red-500', label: 'bg-red-600' }
//         const teks = b.jauh
//           ? `WAJAH TERLALU JAUH (${b.lebar}px)`
//           : `${b.pemilik ? 'PEMILIK' : 'BUKAN PEMILIK'} (${b.jarak.toFixed(2)})`
//         return (
//           <div
//             key={`w${i}`}
//             className={`absolute border-4 transition-[left,top,width,height] duration-150 ease-linear ${warna.garis}`}
//             style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
//           >
//             <span
//               className={`absolute left-0 whitespace-nowrap px-2 py-0.5 text-lg font-bold text-white ${warna.label} ${
//                 b.top < 36 ? 'top-0' : 'bottom-full'
//               }`}
//             >
//               {teks}
//             </span>
//           </div>
//         )
//       })}
//     </div>
//   )
// }