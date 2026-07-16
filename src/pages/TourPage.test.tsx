import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from 'react-router-dom'
import type { PanoramaViewerProps } from '../components/PanoramaViewer'
import { properties } from '../data/properties'
import { TourPage } from './TourPage'

const panoramaMock = vi.hoisted(() => ({
  renders: [] as PanoramaViewerProps[],
}))

vi.mock('../data/properties', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/properties')>()
  return {
    ...actual,
    getFloorPlan: (property: (typeof actual.properties)[number], id: string) => {
      if (id === 'alternate-plan') {
        return { ...property.plans[0], id: 'alternate-plan', name: 'B TYPE' }
      }
      return actual.getFloorPlan(property, id)
    },
  }
})

vi.mock('../components/PanoramaViewer', () => ({
  PanoramaViewer: (props: PanoramaViewerProps) => {
    panoramaMock.renders.push(props)
    return <div data-testid="panorama-viewer" data-src={props.src} />
  },
}))

const route = '/property/asakusa-river-residence/tour/asakusa-river-a'
const rooms = properties[0].plans[0].rooms
const [living, washroom, bedroom, kitchen] = rooms
const livingLabel = living.label
const washroomLabel = washroom.label
const kitchenLabel = kitchen.label
const panoramaHelp = 'ドラッグで見回す · スクロールでズーム'
const stillNotice = 'この画像は360°パノラマではありません'
const genericError = '画像を読み込めませんでした。'
const retryLabel = 'もう一度試す'

let navigate: NavigateFunction | null = null

function NavigationCapture() {
  navigate = useNavigate()
  return null
}

function renderTour(initialEntry = route) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <NavigationCapture />
      <Routes>
        <Route path="/property/:propertyId/tour/:planId" element={<TourPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function requestRoom(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

beforeEach(() => {
  localStorage.clear()
  panoramaMock.renders.length = 0
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('TourPage mixed room tour', () => {
  it('starts with panorama help and four accessible room choices in data order', () => {
    renderTour()

    expect(screen.getByText(panoramaHelp)).toBeInTheDocument()
    const selected = screen.getByRole('button', { name: livingLabel })
    expect(selected).toHaveAttribute('aria-pressed', 'true')
    const roomButtons = rooms.map((room) => screen.getByRole('button', { name: room.label }))
    expect(roomButtons.map((button) => button.textContent)).toEqual([
      livingLabel,
      washroomLabel,
      bedroom.label,
      kitchenLabel,
    ])
  })

  it('replaces the panorama with the fixed kitchen image only after 220ms', () => {
    renderTour()
    requestRoom(kitchenLabel)

    expect(screen.getByRole('button', { name: kitchenLabel })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByAltText(kitchen.alt)).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(219))
    expect(screen.getByTestId('panorama-viewer')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(1))
    const image = screen.getByAltText(kitchen.alt)
    expect(image).toHaveAttribute('src', '/assets/tour/kitchen.jpg')
    expect(screen.getByText(stillNotice)).toBeInTheDocument()
  })

  it('never reveals an intermediate room during a rapid switch', () => {
    renderTour()
    requestRoom(washroomLabel)
    requestRoom(kitchenLabel)

    act(() => vi.runAllTimers())

    expect(screen.queryByAltText(washroom.alt)).not.toBeInTheDocument()
    expect(screen.getByAltText(kitchen.alt)).toBeInTheDocument()
  })

  it('ignores success and error callbacks from a superseded panorama request', () => {
    renderTour()
    const stale = panoramaMock.renders.at(-1)
    expect(stale).toBeDefined()

    requestRoom(kitchenLabel)
    act(() => stale?.onReady())
    expect(screen.getByTestId('viewer-status')).toHaveTextContent('切り替え中')

    act(() => stale?.onError('old error'))
    expect(screen.queryByText(genericError)).not.toBeInTheDocument()
  })

  it('shows a generic in-page error and retries the same asset URL', () => {
    renderTour()
    requestRoom(kitchenLabel)
    act(() => vi.advanceTimersByTime(220))

    const firstImage = screen.getByRole('img')
    const src = firstImage.getAttribute('src')
    fireEvent.error(firstImage)
    expect(screen.getByRole('alert')).toHaveTextContent(genericError)

    fireEvent.click(screen.getByRole('button', { name: retryLabel }))
    const retriedImage = screen.getByRole('img')
    expect(retriedImage).not.toBe(firstImage)
    expect(retriedImage).toHaveAttribute('src', src)
    expect(screen.getByTestId('viewer-status')).toHaveTextContent('読み込み中')

    fireEvent.load(retriedImage)
    expect(screen.getByTestId('viewer-status')).toHaveTextContent('表示中')
  })

  it('keeps panorama callback identity stable through loading and visible renders', () => {
    renderTour()
    const initial = panoramaMock.renders.at(-1)
    expect(initial).toBeDefined()

    act(() => initial?.onReady())
    const visible = panoramaMock.renders.at(-1)

    expect(visible?.onReady).toBe(initial?.onReady)
    expect(visible?.onError).toBe(initial?.onError)
  })

  it('resets room and phase state when a different valid plan reuses the route', () => {
    renderTour()
    requestRoom(kitchenLabel)
    act(() => vi.advanceTimersByTime(220))
    expect(screen.getByAltText(kitchen.alt)).toBeInTheDocument()

    act(() => navigate?.('/property/asakusa-river-residence/tour/alternate-plan'))

    expect(screen.getByRole('heading', { name: /B TYPE/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: livingLabel })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('panorama-viewer')).toBeInTheDocument()
    expect(screen.getByTestId('viewer-status')).toHaveTextContent('読み込み中')
  })

  it('invalidates the pending transition and clears its timer on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout')
    const view = renderTour()
    requestRoom(kitchenLabel)

    view.unmount()
    expect(clearTimeoutSpy).toHaveBeenCalled()
    expect(() => vi.runAllTimers()).not.toThrow()
  })

  it('preserves safe unknown-property and unknown-plan states', () => {
    const propertyView = renderTour('/property/missing/tour/asakusa-river-a')
    expect(screen.getByRole('heading', { name: '物件が見つかりません' })).toBeInTheDocument()
    propertyView.unmount()

    renderTour('/property/asakusa-river-residence/tour/missing')
    expect(screen.getByRole('heading', { name: '間取りが見つかりません' })).toBeInTheDocument()
  })
})
