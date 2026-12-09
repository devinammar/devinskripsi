import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'glass'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-10 flex w-[222px] max-[768px]:w-[180px] max-[640px]:w-[160px] ' +
  'rounded-[12px] text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism biru muda: kaca tembus pandang, tepi putih terang, bayangan biru lembut
const glass =
  'border-2 border-white/80 font-medium text-navy2 backdrop-blur-md ' +
  'bg-[image:linear-gradient(180deg,rgba(214,226,252,0.88)_0%,rgba(198,212,247,0.78)_100%)] ' +
  'shadow-[0_10px_24px_-10px_rgba(60,90,170,0.35),inset_0_1px_0_rgba(255,255,255,0.75)] ' +
  'hover:brightness-95'

const variants: Record<Variant, string> = {
  primary: 'bg-navy3 text-navy hover:bg-navy hover:text-white', // dgn gradient + outline
  secondary: '', // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
  glass
}

export const Button2 = ({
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