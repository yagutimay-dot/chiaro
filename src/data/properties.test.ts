import { describe, expect, it } from 'vitest'
import { getFloorPlan, getProperty, properties } from './properties'

describe('tour room data', () => {
  it('uses panorama mode only for the 2:1 living-room asset', () => {
    const rooms = properties[0].plans[0].rooms
    expect(rooms.map(({ id, mode }) => [id, mode])).toEqual([
      ['living', 'panorama'],
      ['washroom', 'still'],
      ['bedroom', 'still'],
      ['kitchen', 'still'],
    ])
  })

  it('uses the exact fictional Asakusa property and asset URLs', () => {
    expect(properties[0]).toMatchObject({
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
        image: '/assets/floor-plan.png',
        rooms: [
          {
            id: 'living',
            label: 'リビング・ダイニング',
            mode: 'panorama',
            src: '/assets/tour/living-room.png',
            alt: 'リビング・ダイニングの360度パノラマ',
            yaw: 0,
            pitch: 0,
          },
          {
            id: 'washroom',
            label: '洗面室',
            mode: 'still',
            src: '/assets/tour/washroom.jpg',
            alt: '洗面室の固定視点イメージ',
            yaw: 0,
            pitch: 0,
          },
          {
            id: 'bedroom',
            label: 'ベッドルーム / ワークスペース',
            mode: 'still',
            src: '/assets/tour/bedroom.jpg',
            alt: 'ベッドルームのワークスペース固定視点イメージ',
            yaw: 0,
            pitch: 0,
          },
          {
            id: 'kitchen',
            label: 'キッチン',
            mode: 'still',
            src: '/assets/tour/kitchen.jpg',
            alt: 'キッチンの固定視点イメージ',
            yaw: 0,
            pitch: 0,
          },
        ],
      }],
    })
  })

  it('finds properties and floor plans by ID', () => {
    const property = getProperty('asakusa-river-residence')

    expect(property).toBe(properties[0])
    expect(property && getFloorPlan(property, 'asakusa-river-a')).toBe(properties[0].plans[0])
    expect(getProperty('missing')).toBeUndefined()
  })
})
