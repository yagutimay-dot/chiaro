import { useFavorites } from '../hooks/useFavorites'

interface FavoriteButtonProps {
  planId: string
}

export function FavoriteButton({ planId }: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites()
  const selected = isFavorite(planId)

  return (
    <button
      className="favorite-button"
      type="button"
      aria-pressed={selected}
      onClick={() => toggle(planId)}
    >
      <span aria-hidden="true">{selected ? '♥' : '♡'}</span>
      {selected ? 'お気に入りから削除' : 'お気に入りに追加'}
    </button>
  )
}
