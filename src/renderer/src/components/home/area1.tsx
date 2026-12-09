import { useNavigate } from 'react-router-dom'
import { Button1 } from '@renderer/components/button1'
import { Button3 } from '@renderer/components/button3'
import faceIconBlue from '../../assets/icons/faceiconblue.png'

export function Area1() {
  const navigate = useNavigate()

  return (
    <div className="relative h-screen min-[1920px]:w-[1920px] min-[1920px]:justify-self-center">
      <div className="absolute top-0 right-0 pt-5 pr-5">
        <Button3 variant="glass2" onClick={() => navigate('/faceenrollment')}>
          <img src={faceIconBlue} alt="" className="h-6 w-6" />
        </Button3>
      </div>
      <div className="flex h-full items-center justify-center">
        <Button1 variant="glass2" onClick={() => navigate('/pengawasan')}>
          Mode Pengawasan
        </Button1>
      </div>
    </div>
  )
}