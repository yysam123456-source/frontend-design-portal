// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { PlasmaSlider, PlasmaProvider } from '../../vendor/plasma-ui/kernel'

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
  const [volume, setVolume] = useState([42, 100] as [number, number])
  if (compact) {
    return (
      <div className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#07131f' }}>
        <img src="/thumbs/components/plasma-ui/slider.webp" alt="Plasma Slider live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        <div style={{display:'flex',alignItems:'center',gap:18,width:'100%',maxWidth:420}}>
  <PlasmaSlider value={volume[0]} onValueChange={(v) => setVolume([v, volume[1]])} aria-label="Volume" tint="#7dd3fc" style={{flex:1}} />
  <span style={{fontVariantNumeric:'tabular-nums',minWidth:34,textAlign:'right'}}>{volume[0]}</span>
</div>
      </PlasmaProvider>
    </div>
  )
}
