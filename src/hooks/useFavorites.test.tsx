import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFavorites } from './useFavorites'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

it('persists a toggled floor plan', () => {
  const { result, unmount } = renderHook(() => useFavorites())
  act(() => result.current.toggle('asakusa-river-a'))
  expect(result.current.isFavorite('asakusa-river-a')).toBe(true)
  unmount()
  const next = renderHook(() => useFavorites())
  expect(next.result.current.isFavorite('asakusa-river-a')).toBe(true)
})

it('uses the latest favorite value for repeated toggles in one React batch', () => {
  const { result } = renderHook(() => useFavorites())

  act(() => {
    result.current.toggle('asakusa-river-a')
    result.current.toggle('asakusa-river-a')
  })

  expect(result.current.favorites).toEqual([])
  expect(localStorage.getItem('sumika:favorites:v1')).toBe('[]')
})

describe('invalid or unavailable favorite storage', () => {
  it('uses an empty list when stored JSON is malformed', () => {
    localStorage.setItem('sumika:favorites:v1', '{not-json')

    const { result } = renderHook(() => useFavorites())

    expect(result.current.favorites).toEqual([])
  })

  it('uses an empty list when a stored array contains non-string values', () => {
    localStorage.setItem('sumika:favorites:v1', JSON.stringify(['asakusa-river-a', 1]))

    const { result } = renderHook(() => useFavorites())

    expect(result.current.favorites).toEqual([])
  })

  it('uses an empty list when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('storage read failed')
    })

    const { result } = renderHook(() => useFavorites())

    expect(result.current.favorites).toEqual([])
  })

  it('keeps the updated state when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('storage write failed')
    })
    const { result } = renderHook(() => useFavorites())

    act(() => result.current.toggle('asakusa-river-a'))

    expect(result.current.favorites).toEqual(['asakusa-river-a'])
  })
})
