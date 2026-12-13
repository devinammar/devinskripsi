import type { ReactNode } from "react";

/**
 * Background gradient vertikal: putih di atas, biru keabu-abuan di bawah.
 *
 * Pemakaian:
 *   <Gradientbiru className="min-h-screen">
 *     ...isi halaman...
 *   </Gradientbiru>
 */

const ATAS = "#FDFEFD"; // putih
const BAWAH = "#A4C1D6"; // biru

type Props = {
  className?: string;
  children?: ReactNode;
};

export default function Gradientbiru({ className = "", children }: Props) {
  return (
    <div
      className={`relative ${className}`}
      style={{ backgroundImage: `linear-gradient(to bottom, ${ATAS}, ${BAWAH})` }}
    >
      {children}
    </div>
  );
}