// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { Tooltip } from '../../vendor/sketchbook/components/tooltip'
import { SketchProvider } from '../../vendor/sketchbook/lib'
import '../../vendor/sketchbook/styles/globals.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/600.css'
import '@fontsource/caveat/700.css'

const P: React.CSSProperties = { margin: 0, lineHeight: 1.65, color: '#4a4038', fontSize: 16 }
const H: React.CSSProperties = { margin: '0 0 8px', fontFamily: 'Caveat, cursive', fontSize: 26, color: '#2a2a2a' }
const BTN_GHOST: React.CSSProperties = { fontFamily: 'Caveat, cursive', fontSize: 22, padding: '8px 20px', border: '2px solid #2a2a2a', borderRadius: 12, background: '#faf7f0', color: '#2a2a2a', cursor: 'pointer' }
const BTN_SOLID: React.CSSProperties = { fontFamily: 'Caveat, cursive', fontSize: 22, padding: '8px 20px', border: '2px solid #2a2a2a', borderRadius: 12, background: '#2a2a2a', color: '#faf7f0', cursor: 'pointer' }


function Demo() {
  return (
    <div style={{display:'flex',gap:24,alignItems:'center',flexWrap:'wrap',justifyContent:'center',padding:'40px 0'}}>
  <Tooltip content="This is a pencil tip" placement="top" open><button style={BTN_GHOST}>Top</button></Tooltip>
  <Tooltip content="A paper clip note" placement="bottom" open><button style={BTN_GHOST}>Bottom</button></Tooltip>
  <Tooltip content="Margin doodle" placement="right" open><button style={BTN_GHOST}>Right</button></Tooltip>
</div>
  )
}

export default function Preview({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <div aria-hidden="true" className="pointer-events-none flex h-full w-full items-center justify-center overflow-hidden" style={{ background: '#faf7f0' }}>
        <div style={{ width: 760, height: 428, flex: 'none', transform: 'scale(0.42)', transformOrigin: 'center' }}>
          <SketchProvider>
            <div style={{ width: 760, height: 428, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28, boxSizing: 'border-box', background: '#faf7f0', overflow: 'hidden' }}>
              <Demo />
            </div>
          </SketchProvider>
        </div>
      </div>
    )
  }
  return (
    <div data-preview-stage="sketchbook" style={{ background: '#faf7f0', padding: '32px 24px', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 380, boxSizing: 'border-box' }}>
      <SketchProvider>
        <Demo />
      </SketchProvider>
    </div>
  )
}
