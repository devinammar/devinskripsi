import { Gradient } from '@renderer/components/ui/gradient'
import { Area1 } from '../components/home/area1'

export const Home = () => {
  return (
    <div className="relative isolate">
      <Gradient
        className="fixed inset-0 -z-10"
        colors={[
          '#0C183D',
          '#7f8eb4',
          '#0C183D',
          '#0C183D',
          '#7f8eb4',
          '#0C183D',
          '#e6e7ec'
        ]}
        contrast={0}
        intensity={2}
        scale={0.5}
        opacity={1.0}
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
