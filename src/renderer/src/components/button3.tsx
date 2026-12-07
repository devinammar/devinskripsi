import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-10 w-10 ' +
  'rounded-xl text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-navy hover:brightness-110', // dgn gradient + outline
  secondary: 'hover:brightness-95' // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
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
