import { Link } from 'react-router-dom'
import { properties } from '../data/properties'
import { useFavorites } from '../hooks/useFavorites'

export function FavoritesPage() {
  const { favorites } = useFavorites()
  const savedPlans = properties.flatMap((property) => (
    property.plans
      .filter((plan) => favorites.includes(plan.id))
      .map((plan) => ({ plan, property }))
  ))

  return (
    <main id="main-content" className="page-shell favorites-page" tabIndex={-1}>
      <section className="page-intro" aria-labelledby="favorites-title">
        <p className="eyebrow">MY SELECTION</p>
        <h1 id="favorites-title">お気に入り</h1>
        <p className="lead">気になった間取りを、あとからゆっくり比較できます。</p>
      </section>

      {savedPlans.length === 0 ? (
        <section className="favorites-empty">
          <span className="empty-icon" aria-hidden="true">♡</span>
          <h2>お気に入りの間取りはまだありません。</h2>
          <p>物件ページの「お気に入りに追加」から保存できます。</p>
          <Link className="primary-action" to="/">地図から物件を探す</Link>
        </section>
      ) : (
        <ul className="favorites-grid" aria-label="保存した間取り">
          {savedPlans.map(({ plan, property }) => (
            <li key={plan.id}>
              <article className="favorite-card">
                <p className="eyebrow">SAVED PLAN</p>
                <h2>{property.name}</h2>
                <p className="favorite-plan-name">{plan.name}</p>
                <dl className="favorite-specs">
                  <div><dt>間取り</dt><dd>{plan.layout}</dd></div>
                  <div><dt>専有面積</dt><dd>{plan.area}</dd></div>
                </dl>
                <Link
                  aria-label={property.name + ' ' + plan.name}
                  to={'/property/' + property.id}
                >
                  物件詳細を見る <span aria-hidden="true">→</span>
                </Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
