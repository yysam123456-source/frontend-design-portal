// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { Modal } from '../../vendor/sketchbook/components/modal'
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
function ModalDemo(){const [open,setOpen]=useState(false);return (<div style={{position:'relative',width:'100%',minHeight:360,display:'flex',alignItems:'center',justifyContent:'center'}}><button onClick={()=>setOpen(true)} style={BTN_SOLID}>Open dialog</button><div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center'}}><Modal isOpen={open} onClose={()=>setOpen(false)} title="Publish this page?" size="sm" footer={<div style={{display:'flex',gap:12,justifyContent:'flex-end'}}><button onClick={()=>setOpen(false)} style={BTN_GHOST}>Not yet</button><button onClick={()=>setOpen(false)} style={BTN_SOLID}>Publish</button></div>}><p style={P}>Your changes will be saved to the shared sketchbook and visible to everyone with the link.</p></Modal></div></div>)}

function Demo() {
  return (
    <ModalDemo />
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
