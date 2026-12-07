// src/main/alarm.ts
// Menyalakan atau mematikan alarm di laptop lewat Python (/alarm/start dan /alarm/stop)

const API = 'http://127.0.0.1:8000'

export async function setAlarm(nyala: boolean): Promise<boolean> {
  try {
    const res = await fetch(`${API}/alarm/${nyala ? 'start' : 'stop'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(5000)
    })
    if (!res.ok) {
      console.log('[alarm] gagal:', await res.text())
      return false
    }
    console.log(`[alarm] ${nyala ? 'dinyalakan' : 'dimatikan'}`)
    return true
  } catch (e) {
    console.log('[alarm] gagal menghubungi Python:', e instanceof Error ? e.message : e)
    return false
  }
}