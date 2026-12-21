// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { Plasma, PlasmaProvider } from '../../vendor/plasma-ui/kernel'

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
  
  if (compact) {
    return (
      <div className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#07131f' }}>
        <img src="/thumbs/components/plasma-ui/surface.webp" alt="Plasma Surface live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        <div style={{display:'flex',flexWrap:'wrap',gap:20,alignItems:'center',justifyContent:'center'}}>
  <Plasma radius={34} padding={28} draggable style={{width:290,minHeight:150,display:'flex',flexDirection:'column',justifyContent:'center',gap:6}}>
    <span style={{fontSize:12,letterSpacing:'0.16em',textTransform:'uppercase',opacity:0.7}}>Live surface</span>
    <strong style={{fontSize:32,fontWeight:600,letterSpacing:'-0.02em'}}>Liquid glass</strong>
    <span style={{opacity:0.78}}>Drag a panel — it leans, refracts and snaps into place.</span>
  </Plasma>
  <Plasma radius={28} padding={22} draggable style={{width:210,minHeight:130,display:'flex',flexDirection:'column',justifyContent:'center',gap:4}}>
    <span style={{opacity:0.7,fontSize:13}}>Inbox</span>
    <strong style={{fontSize:28,fontWeight:600}}>12 new</strong>
  </Plasma>
</div>
      </PlasmaProvider>
    </div>
  )
}
