// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { PlasmaTabs, PlasmaTabList, PlasmaTab, PlasmaTabPanel, PlasmaProvider } from '../../vendor/plasma-ui/kernel'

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
        <img src="/thumbs/components/plasma-ui/tabs.webp" alt="Plasma Tabs live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        <div style={{width:'100%',maxWidth:500}}>
  <PlasmaTabs defaultValue="design">
    <PlasmaTabList aria-label="Workflow stages">
      <PlasmaTab value="design">Design</PlasmaTab>
      <PlasmaTab value="build">Build</PlasmaTab>
      <PlasmaTab value="ship">Ship</PlasmaTab>
    </PlasmaTabList>
    <PlasmaTabPanel value="design"><p style={{margin:'16px 0 0',opacity:0.85}}>Sketch the layout flat — the plasma adds depth, refraction and light.</p></PlasmaTabPanel>
    <PlasmaTabPanel value="build"><p style={{margin:'16px 0 0',opacity:0.85}}>Surfaces register themselves as they mount and share one WebGL canvas.</p></PlasmaTabPanel>
    <PlasmaTabPanel value="ship"><p style={{margin:'16px 0 0',opacity:0.85}}>Arrow keys move between tabs; the content stays ordinary accessible HTML.</p></PlasmaTabPanel>
  </PlasmaTabs>
</div>
      </PlasmaProvider>
    </div>
  )
}
