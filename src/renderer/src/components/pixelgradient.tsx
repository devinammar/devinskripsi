import { useEffect, useRef, type ReactNode } from "react";

/**
 * Background gradient abstrak yang bergerak, tampilannya kotak-kotak (pixelated) + grain.
 *
 * Triknya: gambar blob gradient di canvas RESOLUSI KECIL (mis. 48x27),
 * lalu di-scale ke full layar pakai `image-rendering: pixelated`.
 * Tiap pixel canvas jadi satu kotak besar -> efek kotak-kotak otomatis.
 *
 * Pemakaian:
 *   <Pixelgradient className="min-h-screen">
 *     <h1 className="text-white">Halo</h1>
 *   </Pixelgradient>
 */

type Blob = {
  color: [number, number, number]; // RGB (hasil dari hex())
  opacity: number; // <- BARU: 0..1 (makin kecil makin transparan)
  cx: number; // titik tengah gerak (0..1)
  cy: number;
  ax: number; // amplitudo gerak horizontal
  ay: number; // amplitudo gerak vertikal
  sx: number; // kecepatan
  sy: number;
  px: number; // phase offset
  py: number;
  r: number; // radius relatif ke lebar canvas
};

// ubah kode hex (#RRGGBB) jadi [R, G, B]
const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const BASE = "#070b1f";
const BLOBS: Blob[] = [
  { color: hex("#2ECC71"), opacity: 0.75, cx: 0.35, cy: 0.3, ax: 0.2, ay: 0.15, sx: 0.5, sy: 0.4, px: 0, py: 1, r: 0.42 }, // hijau
  { color: hex("#18BCD6"), opacity: 0.75, cx: 0.55, cy: 0.5, ax: 0.18, ay: 0.2, sx: 0.35, sy: 0.55, px: 2, py: 0.5, r: 0.34 }, // cyan
  { color: hex("#2962FF"), opacity: 0.75, cx: 0.45, cy: 0.75, ax: 0.25, ay: 0.12, sx: 0.45, sy: 0.3, px: 4, py: 2, r: 0.38 }, // biru
  { color: hex("#22C55E"), opacity: 0.75, cx: 0.85, cy: 0.9, ax: 0.1, ay: 0.1, sx: 0.3, sy: 0.4, px: 1, py: 3, r: 0.3 }, // hijau pojok
];

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.2 -0.1'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

type Props = {
  className?: string;
  children?: ReactNode;
  /** Jumlah kotak horizontal. Makin kecil = kotak makin gede. */
  cols?: number;
  /** Kecepatan animasi, 1 = normal */
  speed?: number;
  /** Kekuatan grain 0..1 */
  grain?: number;
};

export default function Pixelgradient({
  className = "",
  children,
  cols = 60,
  speed = 1,
  grain = 0.35,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const W = cols;
    const H = Math.round((cols * 9) / 16); // rasio 16:9, canvas di-crop pakai object-cover
    canvas.width = W;
    canvas.height = H;

    const draw = (t: number) => {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = BASE;
      ctx.fillRect(0, 0, W, H);

      // 'lighter' = warna saling nambah, hasilnya blend halus antar blob
      ctx.globalCompositeOperation = "lighter";

      for (const b of BLOBS) {
        const x = (b.cx + Math.sin(t * b.sx + b.px) * b.ax) * W;
        const y = (b.cy + Math.cos(t * b.sy + b.py) * b.ay) * H;
        const r = b.r * W;
        const [R, G, B] = b.color;

        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${R},${G},${B},${b.opacity})`); // <- pakai opacity per blob
        g.addColorStop(1, `rgba(${R},${G},${B},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      draw(0);
      return;
    }

    let raf = 0;
    const loop = (ms: number) => {
      draw((ms / 1000) * speed * 0.6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cols, speed]);

  return (
    <div className={`relative isolate overflow-hidden bg-[#070b1f] ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
      />
      {/* grain / noise */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 mix-blend-overlay"
        style={{ backgroundImage: NOISE, opacity: grain }}
      />
      {children}
    </div>
  );
}