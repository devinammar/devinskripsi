import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'glass'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-12 w-[320px] max-[1024px]:h-11 max-[768px]:h-10 max-[1280px]:w-[300px] max-[1024px]:w-[280px] max-[768px]:w-[220px] ' +
  'rounded-[12px] text-p font-medium flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

// glassmorphism navy: kaca biru tua tembus pandang, kilau di kiri atas, tepi putih tipis, bayangan biru lembut
const glass =
  'relative overflow-hidden border border-white/40 text-white backdrop-blur-md ' +
  'bg-[image:radial-gradient(120%_90%_at_8%_0%,rgba(255,255,255,0.30),transparent_55%),linear-gradient(135deg,rgba(25,42,86,0.74)_0%,rgba(38,62,132,0.88)_55%,rgba(30,52,116,0.94)_100%)] ' +
  'shadow-[0_14px_30px_-10px_rgba(25,42,86,0.45),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-10px_18px_-10px_rgba(255,255,255,0.14)] ' +
  'hover:brightness-125'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-white hover:brightness-140', // dgn gradient + outline
  secondary: '', // atur bg dan text sendiri lewat className
  glass
}

export const Button1 = ({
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