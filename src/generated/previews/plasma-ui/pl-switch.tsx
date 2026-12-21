// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { PlasmaSwitch, PlasmaProvider } from '../../vendor/plasma-ui/kernel'

const STAGE: React.CSSProperties = {
  position: 'relative',
  isolation: 'isolate',
  transform: 'translateZ(0)',
  overflow: 'hidden',
  background: 'radial-gradient(120% 90% at 18% 8%, #14364f 0%, #081724 48%, #040a12 100%)',
  color: '#eef8ff',
  fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
}

export default function Preview({ compact }: { compact?: boolean }) {
  const [wifi, setWifi] = useState(true)
  const [focus, setFocus] = useState(false)
  if (compact) {
    return (
      <div className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#07131f' }}>
        <img src="/thumbs/components/plasma-ui/switch.webp" alt="Plasma Switch live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        <div style={{display:'flex',flexDirection:'column',gap:22,alignItems:'flex-start'}}>
  <PlasmaSwitch checked={wifi} onCheckedChange={setWifi} label={wifi ? 'Wi-Fi on' : 'Wi-Fi off'} />
  <PlasmaSwitch checked={focus} onCheckedChange={setFocus} label={focus ? 'Focus mode on' : 'Focus mode off'} checkedTint="#93c5fd" />
</div>
      </PlasmaProvider>
    </div>
  )
}
