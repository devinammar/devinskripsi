import { spawn, type ChildProcess } from 'child_process'
import { app } from 'electron'
import { join } from 'path'

const PORT = 8000
let proc: ChildProcess | null = null

export function startPython(): void {
  // mode dev: python-service ada di root proyek (mode .exe diurus belakangan)
  const dir = join(app.getAppPath(), 'python-service')
  const python = join(dir, 'venv', 'Scripts', 'python.exe')

  proc = spawn(python, ['-m', 'uvicorn', 'main:app', '--port', String(PORT)], { cwd: dir })
  proc.stdout?.on('data', (d) => console.log('[python]', d.toString().trim()))
  proc.stderr?.on('data', (d) => console.log('[python]', d.toString().trim()))
  proc.on('exit', (code) => console.log('[python] berhenti, kode', code))
}

export function stopPython(): void {
  proc?.kill()
  proc = null
}

// menunggu sampai service siap (model dimuat dulu, bisa belasan detik)
export async function waitPythonReady(timeoutMs = 60000): Promise<boolean> {
  const mulai = Date.now()
  while (Date.now() - mulai < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/health`)
      if (r.ok) return true
    } catch {
      // belum siap, coba lagi
    }
    await new Promise((res) => setTimeout(res, 500))
  }
  return false
}