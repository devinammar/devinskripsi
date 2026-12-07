import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-10 flex w-[222px] max-[768px]:w-[180px] max-[640px]:w-[160px] ' +
  'rounded-xl text-p flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

const variants: Record<Variant, string> = {
  primary: 'bg-navy3 text-navy hover:bg-navy hover:text-white', // dgn gradient + outline
  secondary: '' // [atur warna dan warna tulisan sendiri] klo mau nerapin warna tinggal tambahin styling pewarnaan dan pewarnaan ke tulisan (bg-red text-white)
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
