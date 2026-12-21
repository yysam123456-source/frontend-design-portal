import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import HomePage from './components/gallery/HomePage'
import ExplorePage from './components/gallery/ExplorePage'
import CollectionsPage from './components/gallery/CollectionsPage'
import { isLiveShowcaseId } from './components/gallery/LiveShowcases'
import ComponentsPage from './pages/ComponentsPage'

/** `/live/:id/` standalone deep link — opens the home view with the live player running */
function LiveRoute() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const valid = isLiveShowcaseId(id)
  return <HomePage key={location.pathname} initialLive={valid ? id : undefined} />
}

/** Legacy `/showcases/` URLs fold into the new home, preserving query params */
function LegacyShowcases() {
  const location = useLocation()
  return <Navigate to={{ pathname: '/', search: location.search, hash: location.hash }} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage key="home" />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/explore/" element={<ExplorePage />} />
      <Route path="/collections" element={<CollectionsPage />} />
      <Route path="/collections/" element={<CollectionsPage />} />
      <Route path="/live/:id" element={<LiveRoute />} />
      <Route path="/live/:id/" element={<LiveRoute />} />
      <Route path="/components" element={<ComponentsPage />} />
      <Route path="/components/" element={<ComponentsPage />} />
      <Route path="/showcases" element={<LegacyShowcases />} />
      <Route path="/showcases/" element={<LegacyShowcases />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
