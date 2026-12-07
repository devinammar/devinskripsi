import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  pythonReady: (): Promise<boolean> => ipcRenderer.invoke('python:ready'),
  serverInfo: (): Promise<{ ip: string; port: number; url: string }> =>
    ipcRenderer.invoke('server:info'),
  getDeviceStatus: (): Promise<boolean> => ipcRenderer.invoke('device:status'),
  resetPairing: (): Promise<void> => ipcRenderer.invoke('pairing:reset'),
  onDeviceStatus: (cb: (connected: boolean) => void): (() => void) => {
    const handler = (_e: IpcRendererEvent, connected: boolean): void => cb(connected)
    ipcRenderer.on('device:status', handler)
    return () => ipcRenderer.removeListener('device:status', handler)
  },
  sendSignal: (msg: object): void => ipcRenderer.send('signal:send', msg),
  onSignal: (cb: (msg: Record<string, unknown>) => void): (() => void) => {
    const handler = (_e: IpcRendererEvent, msg: Record<string, unknown>): void => cb(msg)
    ipcRenderer.on('signal:message', handler)
    return () => ipcRenderer.removeListener('signal:message', handler)
  },
  checkPose: (
    image: string,
    target: 'depan' | 'kiri' | 'kanan'
  ): Promise<{ ok: boolean; message: string; yaw: number | null }> =>
    ipcRenderer.invoke('enroll:check-pose', image, target),
  saveEnrollment: (photos: string[]): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('enroll:save', photos),
  getEnrollment: (): Promise<{ enrolled: boolean; photos: string[] }> =>
    ipcRenderer.invoke('enroll:get'),
  resetEnrollment: (): Promise<{ ok: boolean }> => ipcRenderer.invoke('enroll:reset'),
  photoMenu: (index: number): Promise<void> => ipcRenderer.invoke('enroll:photoMenu', index),
  watchStart: (): Promise<{ ok: boolean }> => ipcRenderer.invoke('watch:start'),
  watchFrame: (image: string): Promise<unknown> => ipcRenderer.invoke('watch:frame', image),
  watchPerson: (image: string): Promise<unknown> => ipcRenderer.invoke('watch:person', image),
  watchStop: (): Promise<{ ok: boolean }> => ipcRenderer.invoke('watch:stop'),
  rekamMulai: (): Promise<boolean> => ipcRenderer.invoke('rekam:mulai'),
  rekamChunk: (data: ArrayBuffer): Promise<void> => ipcRenderer.invoke('rekam:chunk', data),
  rekamSelesai: (): Promise<void> => ipcRenderer.invoke('rekam:selesai')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}