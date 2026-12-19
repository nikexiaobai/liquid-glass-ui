import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../src/styles/index.css'

const Home = lazy(() => import('./docs/Home').then((m) => ({ default: m.Home })))
const Docs = lazy(() => import('./docs/Docs').then((m) => ({ default: m.Docs })))
const Gallery = lazy(async () => {
  const [app] = await Promise.all([import('./App'), import('./demo.css')])
  return { default: app.App }
})

function Root() {
  const [path, setPath] = useState(location.hash)
  useEffect(() => {
    const change = () => {
      window.scrollTo(0, 0)
      setPath(location.hash)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const home = !path || path === '#' || path === '#/' || path === '#/home'
  return (
    <Suspense fallback={null}>
      {home ? <Home /> : path.startsWith('#/') ? <Docs path={path} /> : <Gallery key={path} />}
    </Suspense>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
