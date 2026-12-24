import { Scene } from './scene/Scene'
import { BootScreen } from './boot/BootScreen'
import { Hud, Tooltip, LoadError } from './ui/Overlay'
import { GuestbookPanel } from './ui/GuestbookPanel'
import { Desktop } from './desktop/Desktop'
import { useApp } from './lib/store'

export default function App() {
  const mode = useApp(s => s.mode)
  return (
    <>
      <Scene />
      <Hud />
      <Tooltip />
      <GuestbookPanel />
      <Desktop />
      <LoadError />
      <BootScreen gone={mode !== 'load'} />
    </>
  )
}
