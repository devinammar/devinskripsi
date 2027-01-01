import type { ButtonHTMLAttributes, CSSProperties } from 'react'

type Variant = 'primary' | 'secondary' | 'glass1' | 'glass2' | 'glass3'

// warna outline per sudut tombol
export type Sudut = {
  kiriAtas: string
  kananAtas: string
  kananBawah: string
  kiriBawah: string
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  sudut?: Partial<Sudut> // timpa warna outline per sudut (hanya untuk glass1, glass2, glass3)
  tebal?: number // tebal outline dalam px (bawaan 2)
}

const base =
  'h-12 w-[320px] max-[1024px]:h-11 max-[768px]:h-10 max-[1280px]:w-[300px] max-[1024px]:w-[280px] max-[768px]:w-[220px] ' +
  'rounded-[12px] text-p font-medium flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism navy
// const glass1 =
//   'overflow-hidden text-white backdrop-blur-lg backdrop-saturate-150 ' +
//   'bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.30),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.64)_0%,rgba(38,62,132,0.78)_55%,rgba(30,52,116,0.84)_100%)] ' +
//   'shadow-[0_14px_30px_-10px_rgba(25,42,86,0.45),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
//   // 'hover:shadow-[0_0_12px_5px_rgba(63,113,200,0.28),0_0_30px_12px_rgba(63,113,200,0.14),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
//   'hover:brightness-108' +
//   'hover:shadow-none '

  const glass1 =
  'overflow-hidden text-white backdrop-blur-lg backdrop-saturate-150 bg-[#fcfcfc] ' +
  'bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.30),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.64)_0%,rgba(38,62,132,0.78)_55%,rgba(30,52,116,0.84)_100%)] ' +
  'shadow-[0_14px_30px_-10px_rgba(25,42,86,0.45),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
  // 'hover:shadow-[0_0_12px_5px_rgba(63,113,200,0.28),0_0_30px_12px_rgba(63,113,200,0.14),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
  'hover:brightness-108'


  // glassmorphism putih
// const glass2 =
//   'overflow-hidden text-navy backdrop-blur-md ' +
//   'bg-[image:radial-gradient(120%_90%_at_10%_0%,rgba(255,255,255,0.7),transparent_55%),linear-gradient(135deg,rgba(255,255,255,0.90)_0%,rgba(232,239,249,0.84)_55%,rgba(220,231,246,0.86)_100%)] ' +
//   'shadow-[0_14px_30px_-12px_rgba(70,100,160,0.42),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)] ' +
//   'hover:shadow-[0_0_12px_5px_rgba(122,176,220,0.28),0_0_30px_12px_rgba(122,176,220,0.14),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)] '

// ini versi yg lebih transparan
const glass2 =
  'overflow-hidden text-[#233972] backdrop-blur-lg backdrop-saturate-150 ' +
  'bg-[image:radial-gradient(120%_90%_at_10%_0%,rgba(255,255,255,0.8),transparent_55%),linear-gradient(135deg,rgba(255,255,255,0.75)_0%,rgba(232,239,249,0.85)_55%,rgba(220,231,246,0.78)_100%)] ' +
  'shadow-[0_14px_30px_-12px_rgba(70,100,160,0.42),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)] ' +
  'hover:shadow-none ' +
  'hover:brightness-110'

// glassmorphism biru muda
const glass3 =
  'text-[#355093] backdrop-blur-md ' +
  'bg-navy3 ' +
  // 'bg-[image:linear-gradient(180deg,rgba(214,226,252,0.98)_0%,rgba(198,212,247,0.88)_100%)] ' +
  'shadow-[0_10px_24px_-10px_rgba(60,90,170,0.35),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  // 'hover:shadow-[0_0_12px_5px_rgba(122,176,220,0.28),0_0_30px_12px_rgba(122,176,220,0.14),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  'hover:shadow-none ' +
  'hover:brightness-102'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-white hover:brightness-140', // dgn gradient + outline
  secondary: '', // atur bg dan text sendiri lewat className
  glass1,
  glass2,
  glass3
}

// warna outline bawaan tiap variant glass (ubah di sini, atau timpa lewat prop `sudut`)
const SUDUT_BAWAAN: Partial<Record<Variant, Sudut>> = {
  glass1: {
    kiriAtas: '#bdc4d7',
    kananAtas: '#7480A8',
    kananBawah: '#bdc4d7',
    kiriBawah: '#4F5D8C'
  },
  glass2: {
    kiriAtas: '#FFFFFF',
    kananAtas: '#C4D7E6',
    kananBawah: '#F7FAFF',
    kiriBawah: '#CCDAE5'
  },
  glass3: {
    kiriAtas: '#FFFFFF',
    kananAtas: '#E6EEFF',
    kananBawah: '#FFFFFF',
    kiriBawah: '#E6EEFF'
  }
}

const LEBAR_SISI = 14 // lebar strip kiri/kanan (px), kira-kira sebesar radius sudut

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

export const Button1 = ({
  variant = 'primary',
  sudut,
  tebal = 3,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) => {
  const bawaan = SUDUT_BAWAAN[variant]
  const warna = bawaan ? { ...bawaan, ...sudut } : null

  // cincin butuh tombol sebagai acuan posisi; jangan timpa kalau pemanggil sudah mengatur posisi sendiri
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