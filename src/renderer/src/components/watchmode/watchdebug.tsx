// =========================================================
// ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
// =========================================================

// import type { WatchHasil } from '../../hooks/useWatch'

// type Props = { watch: { hasil: WatchHasil | null; siap: boolean; error: string | null } }

// export function WatchDebug({ watch }: Props) {
//   const { hasil, siap, error } = watch

//   if (error) {
//     return <p className="mt-3 text-sm text-red-600">Pengawasan gagal: {error}</p>
//   }
//   if (!siap) {
//     return <p className="mt-3 text-sm opacity-70">Memuat model pengawasan...</p>
//   }
//   if (!hasil) {
//     return <p className="mt-3 text-sm opacity-70">Menunggu frame pertama...</p>
//   }

//   const wajah = hasil.orang.flatMap((o) => o.wajah)
//   const jauh = hasil.orang.flatMap((o) => o.jauh)
//   let status = 'Tidak ada orang'
//   if (hasil.asing) status = 'ORANG ASING TERDETEKSI'
//   else if (wajah.length > 0) status = 'Aman (hanya pemilik)'
//   else if (jauh.length > 0) status = 'Ada orang, wajah terlalu jauh (dilewati)'
//   else if (hasil.orang.length > 0) status = 'Ada orang, wajah belum terbaca'

//   return (
//     <div className="mt-3 rounded-md bg-black/70 p-3 text-sm text-white">
//       <p className={hasil.asing ? 'font-bold text-red-400' : 'font-bold text-green-400'}>
//         {status}
//       </p>
//       <p>Orang: {hasil.orang.length}</p>
//       {wajah.map((f, i) => (
//         <p key={`w${i}`}>
//           Wajah {i + 1}: {f.pemilik ? 'PEMILIK' : 'ASING'} (kemiripan {f.kemiripan}, lebar{' '}
//           {f.lebar}px, tajam {f.tajam})
//         </p>
//       ))}
//       {jauh.map((f, i) => (
//         <p key={`j${i}`} className="text-orange-300">
//           Wajah terlalu jauh: lebar {f.lebar}px (minimal 60px)
//         </p>
//       ))}
//       <p className="opacity-70">
//         YOLO {hasil.ms.yolo} ms · wajah {hasil.ms.wajah} ms · total {hasil.ms.total} ms
//       </p>
//     </div>
//   )
// }

// ===============================================================================

import type { WatchHasil } from '../../hooks/useWatch'

type Props = { watch: { hasil: WatchHasil | null; siap: boolean; error: string | null } }

export function WatchDebug({ watch }: Props) {
  const { hasil, siap, error } = watch

  if (error) {
    return <p className="mt-3 text-sm text-red-600">Pengawasan gagal: {error}</p>
  }
  if (!siap) {
    return <p className="mt-3 text-sm opacity-70">Memuat model pengawasan...</p>
  }
  if (!hasil) {
    return <p className="mt-3 text-sm opacity-70">Menunggu frame pertama...</p>
  }

  const wajah = hasil.orang.flatMap((o) => o.wajah)
  const jauh = hasil.orang.flatMap((o) => o.jauh)
  let status = 'Tidak ada orang'
  if (hasil.asing) status = 'ORANG ASING TERDETEKSI'
  else if (wajah.length > 0) status = 'Aman (hanya pemilik)'
  else if (jauh.length > 0) status = 'Ada orang, wajah terlalu jauh (dilewati)'
  else if (hasil.orang.length > 0) status = 'Ada orang, wajah belum terbaca'

  return (
    <div className="mt-3 rounded-md bg-black/70 p-3 text-sm text-white">
      <p className={hasil.asing ? 'font-bold text-red-400' : 'font-bold text-green-400'}>
        {status}
      </p>
      <p>Orang: {hasil.orang.length}</p>
      {wajah.map((f, i) => (
        <p key={`w${i}`}>
          Wajah {i + 1}: {f.pemilik ? 'PEMILIK' : 'ASING'} (jarak {f.jarak}, lebar {f.lebar}px,
          tajam {f.tajam})
        </p>
      ))}
      {jauh.map((f, i) => (
        <p key={`j${i}`} className="text-orange-300">
          Wajah terlalu jauh: lebar {f.lebar}px (minimal 60px)
        </p>
      ))}
      <p className="opacity-70">
        YOLO {hasil.ms.yolo} ms · wajah {hasil.ms.wajah} ms · total {hasil.ms.total} ms
      </p>
    </div>
  )
}