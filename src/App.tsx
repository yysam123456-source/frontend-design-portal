import { Route, Routes, useLocation, useParams } from 'react-router-dom'
import GalleryPage from './components/gallery/GalleryPage'
import { isLiveShowcaseId } from './components/gallery/LiveShowcases'
import ComponentsPage from './pages/ComponentsPage'

/** `/live/:id/` standalone route for the 28 interactive demos (main.tsx owns the BrowserRouter) */
function LiveRoute() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const valid = isLiveShowcaseId(id)
  return <GalleryPage key={location.pathname} initialLive={valid ? id : undefined} />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<GalleryPage key="home" />} />
      <Route path="/live/:id" element={<LiveRoute />} />
      <Route path="/live/:id/" element={<LiveRoute />} />
      <Route path="/components" element={<ComponentsPage />} />
      <Route path="/components/" element={<ComponentsPage />} />
      <Route path="/showcases" element={<GalleryPage key="legacy" />} />
      <Route path="/showcases/" element={<GalleryPage key="legacy" />} />
      <Route path="*" element={<GalleryPage key="fallback" />} />
    </Routes>
  )
}
