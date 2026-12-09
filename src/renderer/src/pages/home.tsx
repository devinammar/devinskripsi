import { Gradient } from '@renderer/components/ui/gradient'
import { Area1 } from '../components/home/area1'

export const Home = () => {
  return (
    <div className="relative isolate">
      <Gradient
        className="fixed inset-0 -z-10"
        colors={[
          '#C4D1F3',
          '#0C183D',
          '#FCFCFC',
          '#0C183D',
          '#C4D1F3',
          '#0C183D',
          '#FCFCFC',
          '#C4D1F3'
        ]}
        contrast={0}
        intensity={2}
        scale={0.3}
        opacity={0.7}
      />
      <Area1 />
    </div>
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
