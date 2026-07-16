import { useRef, useState } from 'react'

const STORAGE_KEY = 'sumika:favorites:v1'

const readFavorites = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')
      ? parsed
      : []
  } catch {
    return []
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(readFavorites)
  const latestFavorites = useRef(favorites)

  const isFavorite = (id: string) => favorites.includes(id)

  const toggle = (id: string) => {
    const nextFavorites = latestFavorites.current.includes(id)
      ? latestFavorites.current.filter((favoriteId) => favoriteId !== id)
      : [...latestFavorites.current, id]

    latestFavorites.current = nextFavorites
    setFavorites(nextFavorites)

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextFavorites))
    } catch {
      // Keep the in-memory favorite when browser storage is unavailable.
    }
  }

  return { favorites, isFavorite, toggle }
}
