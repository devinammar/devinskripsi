import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'glass'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-10 w-10 ' +
  'rounded-[8px] text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism navy: kotak kaca biru tua, kilau di kiri atas, tepi putih tipis, bayangan biru lembut
const glass =
  'relative overflow-hidden border border-white/40 text-white backdrop-blur-md ' +
  'bg-[image:radial-gradient(110%_90%_at_10%_0%,rgba(255,255,255,0.32),transparent_55%),linear-gradient(145deg,rgba(60,82,150,0.80)_0%,rgba(44,66,138,0.92)_60%,rgba(36,58,128,0.96)_100%)] ' +
  'shadow-[0_10px_22px_-8px_rgba(25,42,86,0.5),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-8px_14px_-8px_rgba(255,255,255,0.14)] ' +
  'hover:brightness-125'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-navy hover:brightness-110', // dgn gradient + outline
  secondary: 'hover:brightness-95', // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
  glass
}

export const Button3 = ({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) => (
  <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props}>
    {children}
  </button>
)