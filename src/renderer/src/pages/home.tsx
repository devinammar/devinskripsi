// import { Gradient } from '@renderer/components/ui/gradient'
import Pixelgradient from '@renderer/components/pixelgradient';
import { Area1 } from '../components/home/area1'

export const Home = () => {
  return (
    <Pixelgradient className="relative isolate">
      {/* <Gradient
        className="fixed inset-0 -z-10"
        colors={['#BFCAE9', '#142456', '#142456', '#BFCAE9', '#142456', '#142456', '#BFCAE9']}
        contrast={0}
        intensity={2}
        scale={0.5}
        opacity={1.0}
      /> */}
      <Area1 />
    </Pixelgradient>
  )
}

// ________________________________________________________________________

// ini yg lama (sblm ditambahin theme background dari shadcn)

// import { Area1 } from '../components/home/area1'

// export const Home = () => {
//   return (
//     <div className="relative">
//       <Area1 />
//     </div>
//   )
// }
