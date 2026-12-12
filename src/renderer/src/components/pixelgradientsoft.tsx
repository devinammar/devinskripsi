import { useEffect, useRef, type ReactNode } from "react";

type Blob = {
  color: [number, number, number]; // RGB
  x: number; // posisi 0..1 (kiri -> kanan)
  y: number; // posisi 0..1 (atas -> bawah)
  r: number; // radius, relatif ke lebar
  a: number; // kepekatan dasar 0..1
};

const BASE = "#fcfcfc";

// Nilai BAWAAN kepekatan (dipakai halaman yang nggak ngatur sendiri)
const INTENSITAS_BAWAAN = 2;

const GREEN: [number, number, number] = [243, 255, 248]; // #f3fff8
const CYAN: [number, number, number] = [191, 245, 253]; // #bff5fd
const BLUE: [number, number, number] = [189, 203, 241]; // #bdcbf1

const BLOBS: Blob[] = [
  { color: GREEN, x: 0.15, y: 0.12, r: 0.34, a: 0.42 },
  { color: CYAN, x: 0.17, y: 0.42, r: 0.3, a: 0.45 },
  { color: CYAN, x: 0.65, y: 0.3, r: 0.3, a: 0.38 },
  { color: BLUE, x: 0.28, y: 0.82, r: 0.34, a: 0.45 },
  { color: BLUE, x: 0.47, y: 0.92, r: 0.2, a: 0.45 },
  { color: GREEN, x: 0.78, y: 0.76, r: 0.34, a: 0.4 },
  { color: GREEN, x: 0.8, y: 0.98, r: 0.24, a: 0.45 },
];

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

type Props = {
  className?: string;
  children?: ReactNode;
  /** Jumlah kotak horizontal. Makin kecil = kotak makin gede. */
  cols?: number;
  /** Kekuatan grain 0..1 (0 = tanpa grain) */
  grain?: number;
  /** Kepekatan warna background. Makin kecil makin tipis. */
  intensitas?: number; // <- BARU
};

export default function Pixelgradientsoft({
  className = "",
  children,
  cols = 70,
  grain = 0.1,
  intensitas = INTENSITAS_BAWAAN, // <- BARU
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const W = cols;
    const H = Math.round((cols * 9) / 16);
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = BASE;
    ctx.fillRect(0, 0, W, H);

    for (const b of BLOBS) {
      const [R, G, B] = b.color;
      const alpha = Math.min(1, b.a * intensitas); // <- pakai prop
      const x = b.x * W;
      const y = b.y * H;
      const g = ctx.createRadialGradient(x, y, 0, x, y, b.r * W);
      g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
      g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }, [cols, intensitas]); // <- intensitas ditambah di dependency

  return (
    <div className={`relative isolate overflow-hidden bg-[#fcfcfc] ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 mix-blend-multiply"
        style={{ backgroundImage: NOISE, opacity: grain }}
      />
      {children}
    </div>
  );
}