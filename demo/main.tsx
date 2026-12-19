import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../src/styles/index.css'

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
  return (
    <Suspense fallback={null}>
      {!path || path.startsWith('#/') ? <Docs path={path} /> : <Gallery key={path} />}
    </Suspense>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
