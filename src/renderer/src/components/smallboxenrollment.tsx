export function Smallboxenrollment({
  image,
  onContextMenu
}: {
  image?: string
  onContextMenu?: () => void
}) {
  return (
    <div
      className="aspect-square w-48 overflow-hidden rounded-xl bg-gray-200"
      onContextMenu={
        image
          ? (e) => {
              e.preventDefault()
              onContextMenu?.()
            }
          : undefined
      }
    >
      {image && <img src={image} alt="" className="h-full w-full object-cover" />}
    </div>
  )
}

// _________________________________________________________________________

// ini yg lama

// export function Smallboxenrollment({ image }: { image?: string }) {
//   return (
//     <div className="aspect-square w-40 overflow-hidden bg-gray-200">
//       {image && <img src={image} alt="" className="h-full w-full object-cover" />}
//     </div>
//   )
// }