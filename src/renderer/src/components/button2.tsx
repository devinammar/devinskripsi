import type { ButtonHTMLAttributes, CSSProperties } from 'react'

type Variant = 'primary' | 'secondary' | 'glass'

// warna outline per sudut tombol
export type Sudut = {
  kiriAtas: string
  kananAtas: string
  kananBawah: string
  kiriBawah: string
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  sudut?: Partial<Sudut> // timpa warna outline per sudut (hanya untuk glass)
  tebal?: number // tebal outline dalam px (bawaan 2)
}

const base =
  'h-10 flex w-[222px] max-[768px]:w-[180px] max-[640px]:w-[160px] ' +
  'rounded-[12px] text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism biru muda: kaca tembus pandang, bayangan biru lembut
const glass =
  'font-medium text-navy backdrop-blur-md ' +
  'bg-[image:linear-gradient(135deg,#f4f4f4_0%,#E5E9F5_85%,#D9DDEE_100%)] ' +
  // 'bg-[image:linear-gradient(180deg,rgba(214,226,252,0.98)_0%,rgba(198,212,247,0.88)_100%)] ' 
  'shadow-[0_10px_24px_-10px_rgba(60,90,170,0.43),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  // 'hover:shadow-[0_0_12px_5px_rgba(122,176,220,0.28),0_0_30px_12px_rgba(122,176,220,0.14),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  'hover:shadow-none ' +
  'hover:brightness-102'

const variants: Record<Variant, string> = {
  primary: 'bg-navy3 text-navy hover:bg-navy hover:text-white', // dgn gradient + outline
  secondary: '', // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
  glass
}

// warna outline bawaan variant glass (ubah di sini, atau timpa lewat prop `sudut`)
const SUDUT_BAWAAN: Partial<Record<Variant, Sudut>> = {
  glass: {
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

export const Button2 = ({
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