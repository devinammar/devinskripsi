import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const base =
  'h-12 w-[320px] max-[1024px]:h-11 max-[768px]:h-10 max-[1280px]:w-[300px] max-[1024px]:w-[280px] max-[768px]:w-[220px] ' +
  'rounded-xl text-p font-medium flex items-center justify-center ' +
  'transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

const variants: Record<Variant, string> = {
  primary: 'btn-primary-bg text-white hover:brightness-140', // dgn gradient + outline
  secondary: '' // atur bg dan text sendiri lewat className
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