import type { CSSProperties } from 'react'

interface PeringatanBannerProps {
  pesan: string
  onTutup: () => void
}

// warna outline per sudut (versi merah dari outline glass2)
const SUDUT = {
  kiriAtas: '#FFF4F4',
  kananAtas: '#F2B4B4',
  kananBawah: '#EEA3A3',
  kiriBawah: '#FFE3E3'
}

const TEBAL = 3
const LEBAR_SISI = 14

// cincin outline: sama seperti gayaCincin di button1
function gayaCincin(): CSSProperties {
  const s = SUDUT
  const mask = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)'
  return {
    padding: TEBAL,
    backgroundImage: [
      `linear-gradient(to bottom, ${s.kiriAtas}, ${s.kiriBawah})`,
      `linear-gradient(to bottom, ${s.kananAtas}, ${s.kananBawah})`,
      `linear-gradient(to right, ${s.kiriAtas}, ${s.kananAtas})`,
      `linear-gradient(to right, ${s.kiriBawah}, ${s.kananBawah})`
    ].join(','),
    backgroundSize: `${LEBAR_SISI}px 100%, ${LEBAR_SISI}px 100%, 100% 50%, 100% 50%`,
    backgroundPosition: 'left top, right top, left top, left bottom',
    backgroundRepeat: 'no-repeat',
    backgroundOrigin: 'border-box',
    WebkitMask: mask,
    mask,
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude'
  }
}

// glassmorphism merah: struktur sama seperti glass2, warna diganti merah (#d64545)
const glassMerah =
  'overflow-hidden text-white backdrop-blur-lg backdrop-saturate-150 ' +
  'bg-[image:linear-gradient(135deg,rgba(236,120,120,0.92)_0%,rgba(222,88,88,0.92)_55%,rgba(204,60,60,0.94)_100%)] ' +
  'shadow-[0_10px_24px_-10px_rgba(194,59,59,0.45),inset_0_1px_0_rgba(255,255,255,0.8)]'

// notifikasi peringatan: menempel di bawah layar, 8 px di atas bottom bar HP (ketuk untuk menutup)
export function PeringatanBanner({ pesan, onTutup }: PeringatanBannerProps) {
  return (
    <button
      type="button"
      onClick={onTutup}
      className={`fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 rounded-2xl px-8 py-5 text-left ${glassMerah}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={gayaCincin()}
      />
      <p className="text-[20px] font-semibold text-white">Ancaman Terdeteksi!</p>
      <p className="mt-1 text-p text-white">{pesan}</p>
    </button>
  )
}

// ____________________________________________________________________________

// interface PeringatanBannerProps {
//   pesan: string
//   onTutup: () => void
// }

// // notifikasi peringatan: menempel di bawah layar, 8 px di atas bottom bar HP (ketuk untuk menutup)
// export function PeringatanBanner({ pesan, onTutup }: PeringatanBannerProps) {
//   return (
//     <button
//       type="button"
//       onClick={onTutup}
//       className="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20 rounded-2xl bg-red px-8 py-5 text-left text-white shadow-lg"
//     >
//       <p className="text-[20px] font-semibold">Ancaman Terdeteksi!</p>
//       <p className="mt-1 text-p">{pesan}</p>
//     </button>
//   )
// }