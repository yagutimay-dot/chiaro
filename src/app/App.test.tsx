import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { App } from './App'

beforeEach(() => {
  localStorage.clear()
  window.history.pushState({}, '', '/')
})

afterEach(cleanup)

it('opens the demo property from the Asakusa map', async () => {
  render(<App />)

  fireEvent.click(screen.getByRole('link', {
    name: '浅草リバーレジデンス',
  }))

  const tourLink = await screen.findByRole('link', {
    name: '360°内見を始める',
  })
  expect(tourLink).toHaveAttribute(
    'href',
    '/property/asakusa-river-residence/tour/asakusa-river-a',
  )
})

it('moves focus to the new main content after route navigation', async () => {
  render(<App />)

  fireEvent.click(screen.getByRole('link', {
    name: '浅草リバーレジデンス',
  }))

  const main = await screen.findByRole('main')
  await waitFor(() => expect(main).toHaveFocus())
})

it('marks the active top navigation destination as the current page', () => {
  render(<App />)

  expect(screen.getByRole('link', { name: '地図から探す' }))
    .toHaveAttribute('aria-current', 'page')

  fireEvent.click(screen.getByRole('link', { name: 'お気に入り' }))

  expect(screen.getByRole('link', { name: 'お気に入り' }))
    .toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: '地図から探す' }))
    .not.toHaveAttribute('aria-current')
})

it('exposes the schematic map as one labeled image', () => {
  render(<App />)

  expect(screen.getByRole('img', {
    name: '浅草寺、雷門、隅田川、東京スカイツリー周辺の概略地図',
  })).toBeInTheDocument()
})

it('shows the required Asakusa landmarks and demo property context', () => {
  render(<App />)

  expect(screen.getByText('浅草寺')).toBeInTheDocument()
  expect(screen.getByText('雷門')).toBeInTheDocument()
  expect(screen.getByText('隅田川')).toBeInTheDocument()
  expect(screen.getByText('東京スカイツリー')).toBeInTheDocument()
  expect(screen.getByText('架空のデモ物件')).toBeInTheDocument()
})

it('shows the exact empty state when no plans are favorited', () => {
  window.history.pushState({}, '', '/favorites')

  render(<App />)

  expect(screen.getByText('お気に入りの間取りはまだありません。')).toBeInTheDocument()
})

it('persists a selected plan and resolves it on the favorites page', () => {
  window.history.pushState({}, '', '/property/asakusa-river-residence')
  render(<App />)

  const favoriteButton = screen.getByRole('button', { name: 'お気に入りに追加' })
  fireEvent.click(favoriteButton)
  expect(favoriteButton).toHaveAttribute('aria-pressed', 'true')
  expect(favoriteButton).toHaveAccessibleName('お気に入りから削除')

  fireEvent.click(screen.getByRole('link', { name: 'お気に入り' }))
  expect(screen.getByRole('link', { name: '浅草リバーレジデンス A TYPE' }))
    .toHaveAttribute('href', '/property/asakusa-river-residence')
})

it('shows a safe state for an unknown property', () => {
  window.history.pushState({}, '', '/property/not-a-property')

  render(<App />)

  expect(screen.getByRole('heading', { name: '物件が見つかりません' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '地図に戻る' })).toHaveAttribute('href', '/')
})

it('keeps the floor-plan context visible when its source cannot load', () => {
  window.history.pushState({}, '', '/property/asakusa-river-residence')
  render(<App />)

  const floorPlan = screen.getByRole('img', { name: 'A TYPEの間取り図' })
  fireEvent.error(floorPlan)

  expect(floorPlan).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('間取り画像を読み込めませんでした。')
  expect(screen.getByText('掲載情報は架空のデモデータです。')).toBeInTheDocument()
})

it('shows a safe placeholder for an unknown tour plan', () => {
  window.history.pushState(
    {},
    '',
    '/property/asakusa-river-residence/tour/not-a-plan',
  )

  render(<App />)

  expect(screen.getByRole('heading', { name: '間取りが見つかりません' })).toBeInTheDocument()
})
