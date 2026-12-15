import type { ButtonHTMLAttributes, CSSProperties } from 'react'

type Variant = 'primary' | 'secondary' | 'glass1' | 'glass2'

// warna outline per sudut tombol
export type Sudut = {
  kiriAtas: string
  kananAtas: string
  kananBawah: string
  kiriBawah: string
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  sudut?: Partial<Sudut> // timpa warna outline per sudut (hanya untuk glass1 dan glass2)
  tebal?: number // tebal outline dalam px (bawaan 2)
}

const base =
  'h-10 w-10 ' +
  'rounded-[8px] text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism navy: kotak kaca biru tua, kilau di kiri atas, bayangan biru lembut
const glass1 =
  'overflow-hidden text-white backdrop-blur-lg backdrop-saturate-150 ' +
  'bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.30),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.64)_0%,rgba(38,62,132,0.78)_55%,rgba(30,52,116,0.84)_100%)] ' +
  'shadow-[0_10px_22px_-8px_rgba(25,42,86,0.5),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-8px_14px_-8px_rgba(255,255,255,0.14)] ' +
  'hover:shadow-[0_0_12px_2px_rgba(63,113,200,0.28),0_0_30px_6px_rgba(63,113,200,0.14),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-8px_14px_-8px_rgba(255,255,255,0.14)] ' +
  'hover:brightness-102'

// glassmorphism putih: kotak kaca susu terang, ikon biru navy
// const glass2 =
//   'overflow-hidden text-navy backdrop-blur-md ' +
//   'bg-[image:radial-gradient(110%_90%_at_10%_0%,rgba(255,255,255,0.75),transparent_55%),linear-gradient(145deg,rgba(255,255,255,0.92)_0%,rgba(230,238,249,0.86)_60%,rgba(216,229,246,0.88)_100%)] ' +
//   'shadow-[0_10px_22px_-8px_rgba(70,100,160,0.45),inset_0_1px_0_rgba(255,255,255,0.95)] ' +
//   'hover:shadow-[0_0_12px_2px_rgba(24,188,214,0.28),0_0_30px_6px_rgba(24,188,214,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] ' +
//   'hover:brightness-102'

// ini versi yg lebih transparan
const glass2 =
  'overflow-hidden text-navy backdrop-blur-lg backdrop-saturate-150 ' +
  'bg-[image:radial-gradient(110%_90%_at_10%_0%,rgba(255,255,255,0.8),transparent_55%),linear-gradient(145deg,rgba(255,255,255,0.75)_0%,rgba(230,238,249,0.85)_60%,rgba(216,229,246,0.78)_100%)] ' +
  'shadow-[0_10px_22px_-8px_rgba(70,100,160,0.45),inset_0_1px_0_rgba(255,255,255,0.95)] '
  // 'hover:shadow-[0_0_12px_2px_rgba(252,252,252,0.28),0_0_30px_6px_rgba(252,252,252,0.14),inset_0_1px_0_rgba(255,255,255,0.15)] ' +
  // 'hover:brightness-102'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-navy hover:brightness-110', // dgn gradient + outline
  secondary: 'hover:brightness-95', // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
  glass1,
  glass2
}

// warna outline bawaan tiap variant glass (ubah di sini, atau timpa lewat prop `sudut`)
const SUDUT_BAWAAN: Partial<Record<Variant, Sudut>> = {
  glass1: {
    kiriAtas: '#F7FAFF',
    kananAtas: '#7480A8',
    kananBawah: '#848EAA',
    kiriBawah: '#4F5D8C'
  },
  glass2: {
    kiriAtas: '#FDFEFF',
    kananAtas: '#B8D3F0',
    kananBawah: '#EFF4F7',
    kiriBawah: '#B6D1F0'
  }
}

const LEBAR_SISI = 10 // lebar strip kiri/kanan (px), kira-kira sebesar radius sudut

// cincin outline: 4 gradien sisi (atas, bawah, kiri, kanan) yang di-mask jadi garis tipis
function gayaCincin(s: Sudut, tebal: number): CSSProperties {
  const mask = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)'
  return {
    padding: tebal,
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

export const Button3 = ({
  variant = 'primary',
  sudut,
  tebal = 2,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) => {
  const bawaan = SUDUT_BAWAAN[variant]
  const warna = bawaan ? { ...bawaan, ...sudut } : null

  // cincin butuh tombol sebagai acuan posisi; jangan timpa kalau pemanggil sudah mengatur posisi sendiri
  // (penting: tombol ini dipakai dengan className="absolute right-0 ...")
  const posisiSendiri = /(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className)
  const posisi = warna && !posisiSendiri ? 'relative' : ''

  return (
    <button
      type={type}
      className={`${posisi} ${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {warna && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={gayaCincin(warna, tebal)}
        />
      )}
      {children}
    </button>
  )
}