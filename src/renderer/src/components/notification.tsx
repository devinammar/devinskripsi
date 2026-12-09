import type { HTMLAttributes } from 'react'

// glassmorphism putih: kaca susu tembus pandang, tepi putih, bayangan biru keabuan lembut
const glass =
  'rounded-[16px] border border-white/70 px-8 py-3 text-center text-p text-navy backdrop-blur-xl ' +
  'bg-[image:linear-gradient(135deg,rgba(255,255,255,0.74)_0%,rgba(238,242,251,0.68)_100%)] ' +
  'shadow-[0_18px_40px_-14px_rgba(70,90,150,0.38),inset_0_1px_0_rgba(255,255,255,0.9)]'

export const Notification = ({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={`${glass} ${className}`} {...props}>
    {children}
  </p>
)