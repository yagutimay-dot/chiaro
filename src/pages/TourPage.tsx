import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FavoriteButton } from '../components/FavoriteButton'
import { PanoramaViewer } from '../components/PanoramaViewer'
import { RoomSwitcher } from '../components/RoomSwitcher'
import { StillImageViewer } from '../components/StillImageViewer'
import { getFloorPlan, getProperty, type Room } from '../data/properties'

type ViewerPhase = 'loading' | 'visible' | 'leaving' | 'error'

const SWITCH_DELAY_MS = 220
const GENERIC_MEDIA_ERROR = '画像を読み込めませんでした。'

interface TourExperienceProps {
  property: NonNullable<ReturnType<typeof getProperty>>
  plan: NonNullable<ReturnType<typeof getFloorPlan>>
}

function TourExperience({ property, plan }: TourExperienceProps) {
  const initialRoom = plan.rooms[0]
  const [displayedRoom, setDisplayedRoom] = useState<Room>(initialRoom)
  const [requestedRoomId, setRequestedRoomId] = useState<Room['id']>(initialRoom.id)
  const [displayToken, setDisplayToken] = useState(0)
  const [phase, setPhase] = useState<ViewerPhase>('loading')
  const switchTokenRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    switchTokenRef.current += 1
    if (timerRef.current !== null) clearTimeout(timerRef.current)
  }, [])

  const selectRoom = useCallback((room: Room) => {
    const token = switchTokenRef.current + 1
    switchTokenRef.current = token
    setRequestedRoomId(room.id)
    setPhase('leaving')

    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      if (switchTokenRef.current !== token) return
      timerRef.current = null
      setDisplayedRoom(room)
      setDisplayToken(token)
      setPhase('loading')
    }, SWITCH_DELAY_MS)
  }, [])

  const handleReady = useCallback(() => {
    if (switchTokenRef.current !== displayToken) return
    setPhase('visible')
  }, [displayToken])

  const handleError = useCallback(() => {
    if (switchTokenRef.current !== displayToken) return
    setPhase('error')
  }, [displayToken])

  const retry = useCallback(() => {
    const token = switchTokenRef.current + 1
    switchTokenRef.current = token
    setDisplayToken(token)
    setPhase('loading')
  }, [])

  const phaseText = {
    loading: '読み込み中',
    visible: '表示中',
    leaving: '切り替え中',
    error: '読み込みエラー',
  }[phase]

  return (
    <main id="main-content" className="page-shell tour-page" tabIndex={-1}>
      <nav className="breadcrumbs" aria-label="パンくず">
        <Link to="/">浅草エリア</Link>
        <span aria-hidden="true">/</span>
        <Link to={'/property/' + property.id}>{property.name}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{plan.name} 内見</span>
      </nav>

      <header className="tour-header">
        <div>
          <p className="eyebrow">VIRTUAL TOUR</p>
          <h1>{property.name} / {plan.name}</h1>
          <p className="tour-context">{plan.layout} ・ {plan.area}</p>
        </div>
        <FavoriteButton planId={plan.id} />
      </header>

      <RoomSwitcher
        rooms={plan.rooms}
        selectedRoomId={requestedRoomId}
        onSelect={selectRoom}
      />

      <section className="tour-viewer" aria-labelledby="current-room-title">
        <div className="viewer-heading">
          <div>
            <p className="eyebrow">CURRENT ROOM</p>
            <h2 id="current-room-title">{displayedRoom.label}</h2>
          </div>
          <p data-testid="viewer-status" className={'viewer-status viewer-status-' + phase} aria-live="polite">
            {phaseText}
          </p>
        </div>

        <div className={'viewer-surface viewer-phase-' + phase} aria-busy={phase === 'loading' || phase === 'leaving'}>
          <div className="viewer-media" key={displayedRoom.id + ':' + displayToken}>
            {displayedRoom.mode === 'panorama' ? (
              <PanoramaViewer
                src={displayedRoom.src}
                yaw={displayedRoom.yaw}
                pitch={displayedRoom.pitch}
                onReady={handleReady}
                onError={handleError}
              />
            ) : (
              <StillImageViewer
                src={displayedRoom.src}
                alt={displayedRoom.alt}
                onLoad={handleReady}
                onError={handleError}
              />
            )}
          </div>

          {phase === 'loading' && (
            <div className="viewer-message" aria-hidden="true">画像を読み込んでいます…</div>
          )}
          {phase === 'error' && (
            <div className="viewer-error" role="alert">
              <p>{GENERIC_MEDIA_ERROR}</p>
              <button type="button" onClick={retry}>もう一度試す</button>
            </div>
          )}
          <p className="viewer-corner-hint">
            {displayedRoom.mode === 'panorama'
              ? 'ドラッグで見回す · スクロールでズーム'
              : 'この画像は360°パノラマではありません'}
          </p>
        </div>
      </section>

      <Link className="tour-back-link" to={'/property/' + property.id}>物件詳細に戻る</Link>
    </main>
  )
}

export function TourPage() {
  const { planId, propertyId } = useParams()
  const property = getProperty(propertyId ?? '')

  if (!property) {
    return (
      <main
        id="main-content"
        className="page-shell empty-page"
        tabIndex={-1}
      >
        <h1>物件が見つかりません</h1>
        <Link to="/">地図に戻る</Link>
      </main>
    )
  }

  const plan = getFloorPlan(property, planId ?? '')
  if (!plan) {
    return (
      <main
        id="main-content"
        className="page-shell empty-page"
        tabIndex={-1}
      >
        <h1>間取りが見つかりません</h1>
        <p>指定された間取りの内見は現在表示できません。</p>
        <Link to={'/property/' + property.id}>物件詳細に戻る</Link>
      </main>
    )
  }

  return (
    <TourExperience
      key={property.id + ':' + plan.id}
      property={property}
      plan={plan}
    />
  )
}
