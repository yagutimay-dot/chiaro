import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FavoriteButton } from '../components/FavoriteButton'
import { getProperty } from '../data/properties'

interface PlanCardProps {
  propertyId: string
  plan: NonNullable<ReturnType<typeof getProperty>>['plans'][number]
}

function PlanCard({ propertyId, plan }: PlanCardProps) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <article className="plan-card">
      <figure className={imageFailed ? 'floor-plan floor-plan-error' : 'floor-plan'}>
        <img
          src={plan.image}
          alt={plan.name + 'の間取り図'}
          onError={() => setImageFailed(true)}
        />
        {imageFailed && (
          <figcaption role="alert">
            <span aria-hidden="true">!</span>
            間取り画像を読み込めませんでした。
          </figcaption>
        )}
      </figure>
      <div className="plan-details">
        <p className="eyebrow">FLOOR PLAN</p>
        <h2>{plan.name}</h2>
        <dl className="plan-specs">
          <div>
            <dt>間取り</dt>
            <dd>{plan.layout}</dd>
          </div>
          <div>
            <dt>専有面積</dt>
            <dd>{plan.area}</dd>
          </div>
        </dl>
        <p className="plan-note">
          リビングを中心に、日々の動線をすっきり整えた住戸プランです。
        </p>
        <div className="plan-actions">
          <Link
            className="primary-action"
            to={'/property/' + propertyId + '/tour/' + plan.id}
          >
            360°内見を始める <span aria-hidden="true">→</span>
          </Link>
          <FavoriteButton planId={plan.id} />
        </div>
      </div>
    </article>
  )
}

export function PropertyPage() {
  const { propertyId } = useParams()
  const property = getProperty(propertyId ?? '')

  if (!property) {
    return (
      <main
        id="main-content"
        className="page-shell empty-page"
        tabIndex={-1}
      >
        <p className="eyebrow">PROPERTY NOT FOUND</p>
        <h1>物件が見つかりません</h1>
        <p>指定された物件は現在表示できません。</p>
        <Link to="/">地図に戻る</Link>
      </main>
    )
  }

  return (
    <main id="main-content" className="page-shell property-page" tabIndex={-1}>
      <nav className="breadcrumbs" aria-label="パンくず">
        <Link to="/">浅草エリア</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{property.name}</span>
      </nav>

      <header className="property-hero">
        <div>
          <p className="eyebrow">RIVERSIDE RESIDENCE</p>
          <h1>{property.name}</h1>
          <p className="property-description">{property.description}</p>
        </div>
        <dl className="property-summary">
          <div>
            <dt>所在地</dt>
            <dd>{property.area}</dd>
          </div>
          <div>
            <dt>アクセス</dt>
            <dd>{property.station}</dd>
          </div>
          <div>
            <dt>販売価格</dt>
            <dd>{property.price}</dd>
          </div>
        </dl>
      </header>

      <p className="demo-disclaimer">
        <span aria-hidden="true">i</span>
        掲載情報は架空のデモデータです。
      </p>

      <section className="plans-section" aria-labelledby="plans-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ROOM PLAN</p>
            <h2 id="plans-title">間取りを選ぶ</h2>
          </div>
          <p>暮らし方に合う住戸をご確認ください。</p>
        </div>
        {property.plans.map((plan) => (
          <PlanCard key={plan.id} propertyId={property.id} plan={plan} />
        ))}
      </section>
    </main>
  )
}
