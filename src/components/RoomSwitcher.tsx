import type { Room } from '../data/properties'

interface RoomSwitcherProps {
  rooms: Room[]
  selectedRoomId: Room['id']
  onSelect: (room: Room) => void
}

export function RoomSwitcher({ rooms, selectedRoomId, onSelect }: RoomSwitcherProps) {
  return (
    <div className="room-switcher" aria-label="部屋を選ぶ">
      {rooms.map((room) => (
        <button
          key={room.id}
          type="button"
          aria-pressed={room.id === selectedRoomId}
          onClick={() => onSelect(room)}
        >
          {room.label}
        </button>
      ))}
    </div>
  )
}
