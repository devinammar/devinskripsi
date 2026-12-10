import type { ComponentProps, ReactNode } from 'react'
import { Gradient } from '@renderer/components/ui/gradient'

type GradientProps = ComponentProps<typeof Gradient>

interface BackgroundProps extends Omit<GradientProps, 'children' | 'colors' | 'className'> {
  children?: ReactNode
  className?: string // untuk pembungkus, bukan untuk gradient
  colors?: string[]
}

// warna bawaan background (ubah di sini kalau mau ganti untuk semua halaman)
const WARNA_BAWAAN = [
  '#0C183D',
  '#7f8eb4',
  '#0C183D',
  '#0C183D',
  '#7f8eb4',
  '#0C183D',
  '#e6e7ec'
]

// background gradient bergelombang satu layar; isi halaman ditaruh sebagai children
export function Background({
  children,
  className = '',
  colors = WARNA_BAWAAN,
  ...props
}: BackgroundProps) {
  return (
    <div className={`relative isolate ${className}`}>
      <Gradient
        className="fixed inset-0 -z-10"
        colors={colors}
        type="linear"
        angle={125}
        warp={1.6}
        flow={1}
        scale={0.5}
        softness={1}
        intensity={1.2}
        contrast={0}
        grain={0}
        speed={0.6}
        opacity={1}
        {...props}
      />
      {children}
    </div>
  )
}