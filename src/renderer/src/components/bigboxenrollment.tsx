// ini ada fitur pengarahan pose

// import type { RefObject } from 'react'

// export type FaceStatus = 'idle' | 'ok' | 'bad'

// type Props = {
//   videoRef: RefObject<HTMLVideoElement | null>
//   status?: FaceStatus
// }

// export function Bigboxenrollment({ videoRef, status = 'idle' }: Props) {
//   const border =
//     status === 'ok' ? 'border-green1' : status === 'bad' ? 'border-red' : 'border-transparent'

//   return (
//     <div className={`aspect-video w-150 overflow-hidden rounded-[16px] border-4 bg-black ${border}`}>
//       <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
//     </div>
//   )
// }

// _____________________________________________________________________

import type { RefObject } from 'react'

export function Bigboxenrollment({ videoRef }: { videoRef: RefObject<HTMLVideoElement | null> }) {
  return (
    <div className="aspect-video w-150 overflow-hidden rounded-xl bg-black">
      <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
    </div>
  )
}

// _______________________________________________________________

// ini yg lama

// import type { ReactNode } from 'react'

// export function Bigboxenrollment({ children }: { children?: ReactNode }) {
//   return (
//     <div className="flex aspect-video overflow-hidden w-150 h-100">
//       {children}
//     </div>
//   )
// }