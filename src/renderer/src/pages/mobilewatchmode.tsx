import { useState } from 'react'
import { Button1 } from '@renderer/components/button1'
import { Notification } from '@renderer/components/notification'
import { MobileHeader } from '@renderer/components/mobile/mobileheader'
import { AlarmMenu } from '@renderer/components/mobile/alarmmenu'
import { MobileVideo } from '@renderer/components/mobile/mobilevideo'
import { PeringatanBanner } from '@renderer/components/mobile/peringatanbanner'
import { useMobileWatch } from '@renderer/hooks/useMobileWatch'

export function Mobilewatchmode() {
  const hp = useMobileWatch()
  const [menuTerbuka, setMenuTerbuka] = useState(false)

  return (
    <div className="flex h-dvh flex-col bg-white">
      <div className="relative">
        <MobileHeader
          tersambung={hp.tersambung}
          onMenu={() => hp.tersambung && setMenuTerbuka((m) => !m)}
          tebal={3}
        />
        {menuTerbuka && hp.tersambung && (
          <AlarmMenu nyala={hp.alarmNyala} onToggle={hp.toggleAlarm} />
        )}
      </div>

      {hp.peringatan && (
        <PeringatanBanner pesan={hp.peringatan.pesan} onTutup={hp.tutupPeringatan} />
      )}

      <div className="relative flex-1">
        <MobileVideo stream={hp.stream} onClick={() => setMenuTerbuka(false)} />

        {/* belum tersambung: tombol Sambungkan di tengah, seperti wireframe */}
        {/* tombol selalu di tengah; pesan di bawahnya tanpa menggeser tombol */}
        <div className="pointer-events-none absolute inset-0">
          {!hp.tersambung && !hp.sesiBerakhir && (
            <div className="pointer-events-auto absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <Button1 variant="glass1" tebal={2} onClick={hp.sambungkan}>
                Sambungkan
              </Button1>
            </div>
          )}
          {hp.pesan && (
            <Notification className="absolute inset-x-6 top-1/2 mt-12 px-4! py-3! text-red!">
              {hp.pesan}
            </Notification>
          )}
        </div>
      </div>
    </div>
  )
}

// ______________________________________________________________________

// ini yg lama

// import { useState } from 'react'
// import { Button1 } from '@renderer/components/button1'
// import { MobileHeader } from '@renderer/components/mobile/mobileheader'
// import { AlarmMenu } from '@renderer/components/mobile/alarmmenu'
// import { MobileVideo } from '@renderer/components/mobile/mobilevideo'
// import { PeringatanBanner } from '@renderer/components/mobile/peringatanbanner'
// import { useMobileWatch } from '@renderer/hooks/useMobileWatch'

// export function Mobilewatchmode() {
//   const hp = useMobileWatch()
//   const [menuTerbuka, setMenuTerbuka] = useState(false)

//   return (
//     <div className="flex h-dvh flex-col bg-white">
//       <div className="relative">
//         <MobileHeader
//           tersambung={hp.tersambung}
//           onMenu={() => hp.tersambung && setMenuTerbuka((m) => !m)}
//         />
//         {menuTerbuka && hp.tersambung && (
//           <AlarmMenu nyala={hp.alarmNyala} onToggle={hp.toggleAlarm} />
//         )}
//       </div>

//            {hp.peringatan && (
//         <PeringatanBanner pesan={hp.peringatan.pesan} onTutup={hp.tutupPeringatan} />
//       )}

//       <div className="relative flex-1">
//         <MobileVideo stream={hp.stream} onClick={() => setMenuTerbuka(false)} />

//         {/* belum tersambung: tombol Sambungkan di tengah, seperti wireframe */}
//         {/* tombol selalu di tengah; pesan di bawahnya tanpa menggeser tombol */}
//         <div className="pointer-events-none absolute inset-0">
//           {!hp.tersambung && !hp.sesiBerakhir && (
//             <div className="pointer-events-auto absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
//               <Button1 variant="glass" onClick={hp.sambungkan}>
//                 Sambungkan
//               </Button1>
//             </div>
//           )}
//           {hp.pesan && (
//             <p className="absolute inset-x-6 top-1/2 mt-12 rounded-[12px] bg-white px-4 py-2 text-center text-p text-red">
//               {hp.pesan}
//             </p>
//           )}
//         </div>
//       </div>
//     </div>
//   )
// }
