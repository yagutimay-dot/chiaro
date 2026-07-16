import { Link } from 'react-router-dom'
import { properties } from '../data/properties'

export function MapPage() {
  return (
    <main id="main-content" className="page-shell map-page" tabIndex={-1}>
      <section className="page-intro" aria-labelledby="map-page-title">
        <p className="eyebrow">TOKYO / ASAKUSA</p>
        <h1 id="map-page-title">浅草の住まいを探す</h1>
        <p className="lead">
          街の空気まで想像できる、あたたかな住まい探し。
          気になる物件から間取りと内見イメージをご覧ください。
        </p>
      </section>

      <div className="map-layout">
        <aside className="property-panel" aria-labelledby="property-list-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">SELECTED HOME</p>
              <h2 id="property-list-title">浅草エリアの物件</h2>
            </div>
            <span className="count-badge">{properties.length}件</span>
          </div>
          <ul className="property-list">
            {properties.map((property) => (
              <li key={property.id}>
                <article className="property-card">
                  <div className="property-card-topline">
                    <span className="demo-badge">架空のデモ物件</span>
                    <span>{property.station}</span>
                  </div>
                  <h3>
                    <Link to={'/property/' + property.id}>{property.name}</Link>
                  </h3>
                  <p>{property.area}</p>
                  <div className="property-card-meta">
                    <strong>{property.price}</strong>
                    <span>詳細を見る <span aria-hidden="true">→</span></span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </aside>

        <section className="map-schematic" aria-labelledby="schematic-title">
          <div className="map-toolbar">
            <div>
              <p className="eyebrow">AREA MAP</p>
              <h2 id="schematic-title">浅草周辺マップ</h2>
            </div>
            <p>概略図 / 縮尺なし</p>
          </div>
          <div
            className="map-canvas"
            role="img"
            aria-label="浅草寺、雷門、隅田川、東京スカイツリー周辺の概略地図"
          >
            <span className="map-road map-road-horizontal" aria-hidden="true" />
            <span className="map-road map-road-vertical" aria-hidden="true" />
            <span className="map-river" aria-hidden="true" />
            <span className="landmark landmark-temple">浅草寺</span>
            <span className="landmark landmark-gate">雷門</span>
            <span className="landmark landmark-river">隅田川</span>
            <span className="landmark landmark-tower">東京スカイツリー</span>
            <div className="map-property-pin">
              <span className="pin-dot" aria-hidden="true" />
              <strong>{properties[0]?.name}</strong>
              <small>デモ物件</small>
            </div>
            <span className="map-north" aria-label="北">
              <span aria-hidden="true">↑</span> N
            </span>
          </div>
        </section>
      </div>
    </main>
  )
}
