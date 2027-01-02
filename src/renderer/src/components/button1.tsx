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

// glassmorphism primary
// const glass1 =
//   'overflow-hidden text-white backdrop-blur-lg backdrop-saturate-150 ' +
//   'bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.30),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.64)_0%,rgba(38,62,132,0.78)_55%,rgba(30,52,116,0.84)_100%)] ' +
//   'shadow-[0_14px_30px_-10px_rgba(25,42,86,0.45),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
//   // 'hover:shadow-[0_0_12px_5px_rgba(63,113,200,0.28),0_0_30px_12px_rgba(63,113,200,0.14),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
//   'hover:brightness-108' +
//   'hover:shadow-none '

const glass1 =
  'overflow-hidden text-white bg-[#f4f4f4] ' +
  'bg-[image:linear-gradient(135deg,#192a56_0%,#37497a_65%,#55689e_100%)] ' +
  'shadow-[0_14px_30px_-10px_#192a5673,inset_0_1px_0_#ffffff80,inset_0_-10px_18px_-10px_#ffffff24] '

  // glassmorphism putih
// const glass2 =
//   'overflow-hidden text-navy backdrop-blur-md ' +
//   'bg-[image:radial-gradient(120%_90%_at_10%_0%,rgba(255,255,255,0.7),transparent_55%),linear-gradient(135deg,rgba(255,255,255,0.90)_0%,rgba(232,239,249,0.84)_55%,rgba(220,231,246,0.86)_100%)] ' +
//   'shadow-[0_14px_30px_-12px_rgba(70,100,160,0.42),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)] ' +
//   'hover:shadow-[0_0_12px_5px_rgba(122,176,220,0.28),0_0_30px_12px_rgba(122,176,220,0.14),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-8px_14px_-8px_rgba(150,185,230,0.25)] '

// ini versi yg lebih transparan
const glass2 =
  'overflow-hidden text-navy bg-[#f4f4f4] ' +
  'bg-[image:linear-gradient(135deg,#f4f4f4_0%,#E5E9F5_25%,#C9D0EE_100%)] ' +
  // 'shadow-[0_14px_30px_-12px_#4664a06b,inset_0_1px_0_#fffffff2,inset_0_-8px_14px_-8px_#96b9e640] ' +
  'hover:shadow-none ' +
  'hover:brightness-110'

// glassmorphism secondary
const glass3 =
  'text-navy ' +
  'bg-[image:linear-gradient(135deg,#f4f4f4_0%,#E5E9F5_75%,#D9DDEE_100%)] ' +
  // 'bg-[image:linear-gradient(180deg,rgba(214,226,252,0.98)_0%,rgba(198,212,247,0.88)_100%)] ' +
  'shadow-[0_14px_30px_-10px_#192a5673,inset_0_1px_0_#ffffff80,inset_0_-10px_18px_-10px_#ffffff24] ' +
  // 'hover:shadow-[0_0_12px_5px_rgba(122,176,220,0.28),0_0_30px_12px_rgba(122,176,220,0.14),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  'hover:shadow-none '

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
    kiriAtas: '#4E5C8D',
    kananAtas: '#4E5C8D',
    kananBawah: '#192a56',
    kiriBawah: '#77809e'
  },
  glass2: {
    kiriAtas: '#d7dbed',
    kananAtas: '#C4D7E6',
    kananBawah: '#F7FAFF',
    kiriBawah: '#CCDAE5'
  },
  glass3: {
    kiriAtas: '#192a56',
    kananAtas: '#4E5C8D',
    kananBawah: '#192a56',
    kiriBawah: '#5c627a'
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