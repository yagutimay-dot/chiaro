import { useEffect } from 'react'
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { FavoritesPage } from '../pages/FavoritesPage'
import { MapPage } from '../pages/MapPage'
import { PropertyPage } from '../pages/PropertyPage'
import { TourPage } from '../pages/TourPage'
import './App.css'

const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function RouteFocus() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.querySelector<HTMLElement>('#main-content')?.focus()
  }, [pathname])

  return null
}

export function App() {
  return (
    <BrowserRouter basename={routerBase}>
      <a className="skip-link" href="#main-content">本文へ移動</a>
      <header className="site-header">
        <Link className="brand" to="/" aria-label="SUMIKA ホーム">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SUMIKA</span>
        </Link>
        <nav aria-label="メインナビゲーション">
          <NavLink to="/" end>地図から探す</NavLink>
          <NavLink to="/favorites">お気に入り</NavLink>
        </nav>
      </header>
      <RouteFocus />
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/property/:propertyId" element={<PropertyPage />} />
        <Route path="/property/:propertyId/tour/:planId" element={<TourPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route
          path="*"
          element={(
            <main
              id="main-content"
              className="page-shell empty-page"
              tabIndex={-1}
            >
              <p className="eyebrow">404</p>
              <h1>ページが見つかりません</h1>
              <p>指定されたページは移動したか、URLが正しくない可能性があります。</p>
              <Link to="/">地図に戻る</Link>
            </main>
          )}
        />
      </Routes>
    </BrowserRouter>
  )
}
