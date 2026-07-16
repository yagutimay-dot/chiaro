export type RoomMode = 'panorama' | 'still'

export interface Room {
  id: 'living' | 'washroom' | 'bedroom' | 'kitchen'
  label: string
  mode: RoomMode
  src: string
  alt: string
  yaw: number
  pitch: number
}

export interface FloorPlan {
  id: string
  name: string
  area: string
  layout: string
  image: string
  rooms: Room[]
}

export interface Property {
  id: string
  name: string
  area: string
  price: string
  station: string
  description: string
  plans: FloorPlan[]
}

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`

export const properties: Property[] = [{
  id: 'asakusa-river-residence',
  name: '浅草リバーレジデンス',
  area: '東京都台東区浅草（デモ）',
  price: '8,980万円〜',
  station: '浅草駅 徒歩6分（デモ）',
  description: '隅田川の光と下町の温もりを感じる、架空のデモ物件です。',
  plans: [{
    id: 'asakusa-river-a',
    name: 'A TYPE',
    area: '72.4㎡',
    layout: '2LDK + WIC',
    image: assetUrl('assets/floor-plan.png'),
    rooms: [
      { id: 'living', label: 'リビング・ダイニング', mode: 'panorama', src: assetUrl('assets/tour/living-room.png'), alt: 'リビング・ダイニングの360度パノラマ', yaw: 0, pitch: 0 },
      { id: 'washroom', label: '洗面室', mode: 'still', src: assetUrl('assets/tour/washroom.jpg'), alt: '洗面室の固定視点イメージ', yaw: 0, pitch: 0 },
      { id: 'bedroom', label: 'ベッドルーム / ワークスペース', mode: 'still', src: assetUrl('assets/tour/bedroom.jpg'), alt: 'ベッドルームのワークスペース固定視点イメージ', yaw: 0, pitch: 0 },
      { id: 'kitchen', label: 'キッチン', mode: 'still', src: assetUrl('assets/tour/kitchen.jpg'), alt: 'キッチンの固定視点イメージ', yaw: 0, pitch: 0 },
    ],
  }],
}]

export const getProperty = (id: string) => properties.find((item) => item.id === id)
export const getFloorPlan = (property: Property, id: string) => property.plans.find((item) => item.id === id)
