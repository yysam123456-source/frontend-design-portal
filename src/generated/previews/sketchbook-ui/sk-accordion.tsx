// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { Accordion, AccordionItem } from '../../vendor/sketchbook/components/accordion'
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
    <Accordion maxWidth="620px">
  <AccordionItem title="What makes a sketch feel alive?" defaultOpen number={1}><p style={P}>Uneven strokes, paper grain and a little motion. Every border is drawn as an SVG path that gently wobbles on hover.</p></AccordionItem>
  <AccordionItem title="Can I restyle the palette?" number={2}><p style={P}>Yes. Pass a colors object to swap paper, ink and accent values without touching the drawing logic.</p></AccordionItem>
  <AccordionItem title="Does it work with Tailwind?" number={3}><p style={P}>The components ship their own CSS. Tailwind is optional — bring it only if you want utility classes.</p></AccordionItem>
</Accordion>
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
