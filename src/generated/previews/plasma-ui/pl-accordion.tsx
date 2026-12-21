// @ts-nocheck
import { useState } from 'react'
import type React from 'react'
import { PlasmaAccordion, PlasmaAccordionItem, PlasmaProvider } from '../../vendor/plasma-ui/kernel'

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
        <img src="/thumbs/components/plasma-ui/accordion.webp" alt="Plasma Accordion live preview" className="h-full w-full object-cover" loading="lazy" />
      </div>
    )
  }
  return (
    <div data-preview-stage="plasma" style={{ ...STAGE, minHeight: 460, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
      <PlasmaProvider mood="tidal" theme="dark" maxSurfaces={16}>
        <div style={{width:'100%',maxWidth:500}}>
  <PlasmaAccordion defaultValue={['what']}>
    <PlasmaAccordionItem value="what" title="What is it?">One shared plasma on a single WebGL2 canvas behind the DOM — every panel is a piece of the same liquid.</PlasmaAccordionItem>
    <PlasmaAccordionItem value="fuse" title="Why do items fuse?">Surfaces that touch blend into one; flush edges stay straight while the interior flows.</PlasmaAccordionItem>
    <PlasmaAccordionItem value="a11y" title="Is it accessible?">The content is ordinary HTML with roving focus and keyboard controls; the canvas only draws.</PlasmaAccordionItem>
  </PlasmaAccordion>
</div>
      </PlasmaProvider>
    </div>
  )
}
