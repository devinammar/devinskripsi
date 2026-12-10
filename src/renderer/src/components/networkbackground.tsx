import { useEffect, useRef } from 'react'

// ===== pengaturan tampilan (ubah di sini) =====
const JARAK_SAMBUNG = 180 // dua dot dihubungkan garis kalau jaraknya kurang dari ini (px)
const RADIUS_DOT = 2 // ukuran dot (px)
const WARNA_DOT = '#ffffff'
const LEBAR_GARIS = 4// ketebalan garis (px)
const WARNA_GARIS = '255, 255, 255' // format R, G, B
const OPACITY_GARIS = 0.7 // 0 sampai 1, makin besar makin jelas
const LUAS_PER_DOT = 18000 // makin kecil, makin banyak dot
const KECEPATAN = 0.5 // makin besar, makin cepat bergerak

type Particle = { x: number; y: number; vx: number; vy: number }

export default function Networkbackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!canvas || !ctx) return

    let animationId: number
    let width = 0
    let height = 0

    const particles: Particle[] = []

    const buatDot = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * KECEPATAN,
      vy: (Math.random() - 0.5) * KECEPATAN
    })

    // jumlah dot menyesuaikan luas layar
    const targetJumlah = (): number =>
      Math.min(160, Math.max(40, Math.round((width * height) / LUAS_PER_DOT)))

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const lamaW = width
      const lamaH = height

      width = window.innerWidth
      height = window.innerHeight

      canvas.width = width * dpr
      canvas.height = height * dpr

      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // ukuran jendela berubah: sebarkan ulang posisi dot ke ukuran baru
      if (lamaW > 0 && lamaH > 0) {
        particles.forEach((p) => {
          p.x *= width / lamaW
          p.y *= height / lamaH
        })
      }

      // tambah atau kurangi dot sesuai luas layar
      const target = targetJumlah()
      while (particles.length < target) particles.push(buatDot())
      particles.length = Math.min(particles.length, target)
    }

    resize()

    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      // Gerakkan titik
      particles.forEach((p) => {
        p.x += p.vx
        p.y += p.vy

        // Pantulkan titik di tepi layar
        if (p.x < 0) {
          p.x = 0
          p.vx = Math.abs(p.vx)
        } else if (p.x > width) {
          p.x = width
          p.vx = -Math.abs(p.vx)
        }
        if (p.y < 0) {
          p.y = 0
          p.vy = Math.abs(p.vy)
        } else if (p.y > height) {
          p.y = height
          p.vy = -Math.abs(p.vy)
        }
      })

      // Hubungkan titik yang berdekatan (digambar dulu supaya dot ada di atas garis)
      ctx.lineWidth = LEBAR_GARIS
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y

          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < JARAK_SAMBUNG) {
            const opacity = 1 - dist / JARAK_SAMBUNG

            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)

            ctx.strokeStyle = `rgba(${WARNA_GARIS}, ${opacity * OPACITY_GARIS})`
            ctx.stroke()
          }
        }
      }

      // Gambar titik
      ctx.fillStyle = WARNA_DOT
      particles.forEach((p) => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, RADIUS_DOT, 0, Math.PI * 2)
        ctx.fill()
      })

      animationId = requestAnimationFrame(animate)
    }

    animate()

    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 -z-10" />
}