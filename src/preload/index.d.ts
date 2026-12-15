// =========================================================
// ini agar sesuai dgn cosine similarity (berdasarkan kemiripan)
// =========================================================

// import { ElectronAPI } from '@electron-toolkit/preload'

// // pesan signaling WebRTC (laptop <-> HP lewat Socket.IO)
// interface Signal {
//   type: 'offer' | 'answer' | 'candidate' | 'stop'
//   sesi: string
//   sdp?: RTCSessionDescriptionInit
//   candidate?: RTCIceCandidateInit
// }

// // hasil satu frame dari pipeline Python (YOLO -> MTCNN -> ArcFace)
// interface WatchWajah {
//   kemiripan: number // cosine similarity ke embedding pemilik (makin tinggi = makin mirip)
//   pemilik: boolean
//   lebar: number
//   conf: number
//   tajam: number
//   box: number[]
// }

// interface WatchOrang {
//   box: number[]
//   conf: number
//   wajah: WatchWajah[]
//   jauh: { lebar: number; conf: number; box: number[] }[]
// }

// interface WatchHasil {
//   orang: WatchOrang[]
//   asing: boolean
//   ms: { yolo: number; wajah: number; total: number }
// }

// interface WatchPerson {
//   orang: { box: number[]; conf: number }[]
// }

// interface Api {
//   pythonReady(): Promise<boolean>
//   serverInfo(): Promise<{ ip: string; port: number; url: string }>
//   getDeviceStatus(): Promise<boolean>
//   resetPairing(): Promise<void>
//   onDeviceStatus(cb: (connected: boolean) => void): () => void
//   sendSignal(msg: Signal): void
//   onSignal(cb: (msg: Signal) => void): () => void
//   checkPose(
//     image: string,
//     target: 'depan' | 'kiri' | 'kanan'
//   ): Promise<{ ok: boolean; message: string; yaw: number | null }>
//   saveEnrollment(photos: string[]): Promise<{ ok: boolean }>
//   getEnrollment(): Promise<{ enrolled: boolean; photos: string[] }>
//   resetEnrollment(): Promise<{ ok: boolean }>
//   photoMenu(index: number): Promise<void>
//   watchStart(): Promise<{ ok: boolean }>
//   watchFrame(image: string): Promise<WatchHasil>
//   watchPerson(image: string): Promise<WatchPerson>
//   watchStop(): Promise<{ ok: boolean }>
//   rekamMulai(): Promise<boolean>
//   rekamChunk(data: ArrayBuffer): Promise<void>
//   rekamSelesai(): Promise<void>
// }

// declare global {
//   interface Window {
//     electron: ElectronAPI
//     api: Api
//   }
// }

// ===============================================================================

import { ElectronAPI } from '@electron-toolkit/preload'

// pesan signaling WebRTC (laptop <-> HP lewat Socket.IO)
interface Signal {
  type: 'offer' | 'answer' | 'candidate' | 'stop'
  sesi: string
  sdp?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}

// hasil satu frame dari pipeline Python (YOLO -> MTCNN -> ArcFace)
interface WatchWajah {
  jarak: number
  pemilik: boolean
  lebar: number
  conf: number
  tajam: number
  box: number[]
}

interface WatchOrang {
  box: number[]
  conf: number
  wajah: WatchWajah[]
  jauh: { lebar: number; conf: number; box: number[] }[]
}

interface WatchHasil {
  orang: WatchOrang[]
  asing: boolean
  ms: { yolo: number; wajah: number; total: number }
}

interface WatchPerson {
  orang: { box: number[]; conf: number }[]
}

interface Api {
  pythonReady(): Promise<boolean>
  serverInfo(): Promise<{ ip: string; port: number; url: string }>
  getDeviceStatus(): Promise<boolean>
  resetPairing(): Promise<void>
  onDeviceStatus(cb: (connected: boolean) => void): () => void
  sendSignal(msg: Signal): void
  onSignal(cb: (msg: Signal) => void): () => void
  checkPose(
    image: string,
    target: 'depan' | 'kiri' | 'kanan'
  ): Promise<{ ok: boolean; message: string; yaw: number | null }>
  saveEnrollment(photos: string[]): Promise<{ ok: boolean }>
  getEnrollment(): Promise<{ enrolled: boolean; photos: string[] }>
  resetEnrollment(): Promise<{ ok: boolean }>
  photoMenu(index: number): Promise<void>
  watchStart(): Promise<{ ok: boolean }>
  watchFrame(image: string): Promise<WatchHasil>
  watchPerson(image: string): Promise<WatchPerson>
  watchStop(): Promise<{ ok: boolean }>
  rekamMulai(): Promise<boolean>
  rekamChunk(data: ArrayBuffer): Promise<void>
  rekamSelesai(): Promise<void>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}