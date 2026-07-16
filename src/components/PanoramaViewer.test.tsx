import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PanoramaViewer } from './PanoramaViewer'

const threeMocks = vi.hoisted(() => ({
  cameras: [] as Array<{
    aspect: number
    position: { set: ReturnType<typeof vi.fn> }
    updateProjectionMatrix: ReturnType<typeof vi.fn>
  }>,
  controls: [] as Array<{
    enablePan: boolean
    enableZoom: boolean
    enableDamping: boolean
    dampingFactor: number
    minDistance: number
    maxDistance: number
    target: { set: ReturnType<typeof vi.fn> }
    update: ReturnType<typeof vi.fn>
    dispose: ReturnType<typeof vi.fn>
  }>,
  geometries: [] as Array<{
    scale: ReturnType<typeof vi.fn>
    dispose: ReturnType<typeof vi.fn>
  }>,
  materials: [] as Array<{
    map: unknown
    needsUpdate: boolean
    dispose: ReturnType<typeof vi.fn>
  }>,
  renderers: [] as Array<{
    domElement: HTMLCanvasElement
    setPixelRatio: ReturnType<typeof vi.fn>
    setSize: ReturnType<typeof vi.fn>
    render: ReturnType<typeof vi.fn>
    renderLists: { dispose: ReturnType<typeof vi.fn> }
    dispose: ReturnType<typeof vi.fn>
    forceContextLoss: ReturnType<typeof vi.fn>
  }>,
  scenes: [] as Array<{ add: ReturnType<typeof vi.fn> }>,
  textureLoads: [] as Array<{
    src: string
    onLoad: (texture: { colorSpace: unknown; dispose: ReturnType<typeof vi.fn> }) => void
    onError: () => void
  }>,
  geometryConstructor: vi.fn(),
  rendererConstructor: vi.fn(),
  failures: {
    renderer: false,
    resizeObserver: false,
  },
}))

vi.mock('three', () => {
  class Scene {
    add = vi.fn()

    constructor() {
      threeMocks.scenes.push(this)
    }
  }

  class PerspectiveCamera {
    aspect = 1
    position = { set: vi.fn() }
    updateProjectionMatrix = vi.fn()

    constructor() {
      threeMocks.cameras.push(this)
    }
  }

  class WebGLRenderer {
    domElement = document.createElement('canvas')
    setPixelRatio = vi.fn()
    setSize = vi.fn()
    render = vi.fn()
    renderLists = { dispose: vi.fn() }
    dispose = vi.fn()
    forceContextLoss = vi.fn()

    constructor(options: unknown) {
      threeMocks.rendererConstructor(options)
      if (threeMocks.failures.renderer) throw new Error('renderer failed')
      threeMocks.renderers.push(this)
    }
  }

  class SphereGeometry {
    scale = vi.fn()
    dispose = vi.fn()

    constructor(...args: unknown[]) {
      threeMocks.geometryConstructor(...args)
      threeMocks.geometries.push(this)
    }
  }

  class MeshBasicMaterial {
    map: unknown = null
    needsUpdate = false
    dispose = vi.fn()

    constructor() {
      threeMocks.materials.push(this)
    }
  }

  class TextureLoader {
    load(
      src: string,
      onLoad: (texture: { colorSpace: unknown; dispose: ReturnType<typeof vi.fn> }) => void,
      _onProgress: unknown,
      onError: () => void,
    ) {
      threeMocks.textureLoads.push({ src, onLoad, onError })
    }
  }

  return {
    Mesh: class Mesh {},
    MeshBasicMaterial,
    PerspectiveCamera,
    Scene,
    SphereGeometry,
    SRGBColorSpace: 'srgb',
    TextureLoader,
    WebGLRenderer,
  }
})

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => ({
  OrbitControls: class OrbitControls {
    enablePan = true
    enableZoom = false
    enableDamping = false
    dampingFactor = 0
    minDistance = 0
    maxDistance = Infinity
    target = { set: vi.fn() }
    update = vi.fn()
    dispose = vi.fn()

    constructor() {
      threeMocks.controls.push(this)
    }
  },
}))

type ResizeCallback = (entries: Array<{ contentRect: { width: number; height: number } }>) => void

const resizeMocks = {
  callbacks: [] as ResizeCallback[],
  observers: [] as Array<{
    observe: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }>,
}

const animationFrames = new Map<number, FrameRequestCallback>()
let nextAnimationFrameId = 1
const requestAnimationFrameMock = vi.fn((callback: FrameRequestCallback) => {
  const id = nextAnimationFrameId
  nextAnimationFrameId += 1
  animationFrames.set(id, callback)
  return id
})
const cancelAnimationFrameMock = vi.fn()

function runAnimationFrame(id: number) {
  const callback = animationFrames.get(id)
  if (!callback) throw new Error(`Animation frame ${id} was not scheduled`)
  animationFrames.delete(id)
  callback(16)
}

function createTexture() {
  return { colorSpace: 'unset', dispose: vi.fn() }
}

function renderViewer(overrides: Partial<React.ComponentProps<typeof PanoramaViewer>> = {}) {
  const props = {
    src: '/living-room.png',
    yaw: Math.PI / 2,
    pitch: 0.25,
    onReady: vi.fn(),
    onError: vi.fn(),
    ...overrides,
  }

  return { ...render(<PanoramaViewer {...props} />), props }
}

beforeEach(() => {
  for (const value of Object.values(threeMocks)) {
    if (Array.isArray(value)) value.length = 0
    else if ('mockClear' in value) value.mockClear()
  }
  threeMocks.failures.renderer = false
  threeMocks.failures.resizeObserver = false
  resizeMocks.callbacks.length = 0
  resizeMocks.observers.length = 0
  requestAnimationFrameMock.mockClear()
  cancelAnimationFrameMock.mockClear()
  animationFrames.clear()
  nextAnimationFrameId = 1

  vi.stubGlobal('requestAnimationFrame', requestAnimationFrameMock)
  vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrameMock)
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      observe = vi.fn()
      disconnect = vi.fn()

      constructor(callback: ResizeCallback) {
        if (threeMocks.failures.resizeObserver) throw new Error('observer failed')
        resizeMocks.callbacks.push(callback)
        resizeMocks.observers.push(this)
      }
    },
  )
})

afterEach(cleanup)

describe('PanoramaViewer', () => {
  it('creates an accessible inward-facing panorama with a spherical view direction', () => {
    renderViewer()

    const cosPitch = Math.cos(0.25)
    const direction = {
      x: cosPitch * Math.sin(Math.PI / 2),
      y: Math.sin(0.25),
      z: -cosPitch * Math.cos(Math.PI / 2),
    }

    expect(screen.getByRole('img', { name: 'リビング・ダイニングの360度パノラマ' })).toBeInTheDocument()
    expect(threeMocks.geometryConstructor).toHaveBeenCalledWith(100, 64, 40)
    expect(threeMocks.geometries[0].scale).toHaveBeenCalledWith(-1, 1, 1)
    expect(threeMocks.cameras[0].position.set).toHaveBeenCalledWith(
      -direction.x * 0.01,
      -direction.y * 0.01,
      -direction.z * 0.01,
    )
    expect(threeMocks.controls[0]).toMatchObject({
      enablePan: false,
      enableZoom: true,
      enableDamping: true,
      dampingFactor: 0.06,
    })
    expect(threeMocks.controls[0].target.set).toHaveBeenCalledWith(0, 0, 0)
    expect(threeMocks.controls[0].minDistance).toBeGreaterThan(0)
    expect(Number.isFinite(threeMocks.controls[0].minDistance)).toBe(true)
    expect(threeMocks.controls[0].maxDistance).toBeGreaterThan(threeMocks.controls[0].minDistance)
    expect(threeMocks.controls[0].maxDistance).toBeLessThan(100)
    expect(Number.isFinite(threeMocks.controls[0].maxDistance)).toBe(true)
    expect(threeMocks.controls[0].update).toHaveBeenCalled()
    expect(threeMocks.scenes[0].add).toHaveBeenCalledTimes(1)
  })

  it('observes the host and renders an animation frame', () => {
    renderViewer()

    const host = screen.getByRole('img')
    expect(resizeMocks.observers[0].observe).toHaveBeenCalledWith(host)
    expect(threeMocks.renderers[0].render).toHaveBeenCalledTimes(1)
    expect(requestAnimationFrameMock).toHaveBeenCalledTimes(1)
  })

  it('updates projection and renderer size only for positive dimensions', () => {
    renderViewer()
    const callback = resizeMocks.callbacks[0]

    callback([{ contentRect: { width: 0, height: 480 } }])
    callback([{ contentRect: { width: 640, height: 0 } }])
    expect(threeMocks.cameras[0].updateProjectionMatrix).not.toHaveBeenCalled()
    expect(threeMocks.renderers[0].setSize).not.toHaveBeenCalled()

    callback([{ contentRect: { width: 800, height: 400 } }])
    expect(threeMocks.cameras[0].aspect).toBe(2)
    expect(threeMocks.cameras[0].updateProjectionMatrix).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].setSize).toHaveBeenCalledWith(800, 400, false)
  })

  it('attaches a successfully loaded sRGB texture and reports readiness', () => {
    const { props } = renderViewer()
    const texture = createTexture()

    expect(threeMocks.textureLoads[0].src).toBe('/living-room.png')
    threeMocks.textureLoads[0].onLoad(texture)

    expect(texture.colorSpace).toBe('srgb')
    expect(threeMocks.materials[0].map).toBe(texture)
    expect(threeMocks.materials[0].needsUpdate).toBe(true)
    expect(props.onReady).toHaveBeenCalledTimes(1)
    expect(props.onError).not.toHaveBeenCalled()
  })

  it('reports a Japanese message when texture loading fails', () => {
    const { props } = renderViewer()

    expect(() => threeMocks.textureLoads[0].onError()).not.toThrow()
    expect(props.onError).toHaveBeenCalledWith('パノラマ画像を読み込めませんでした。')
    expect(props.onReady).not.toHaveBeenCalled()
  })

  it('cancels the latest scheduled frame and releases every owned resource on unmount', () => {
    const { unmount } = renderViewer()
    const texture = createTexture()
    threeMocks.textureLoads[0].onLoad(texture)
    const canvas = threeMocks.renderers[0].domElement

    expect(requestAnimationFrameMock).toHaveReturnedWith(1)
    runAnimationFrame(1)
    expect(requestAnimationFrameMock).toHaveReturnedWith(2)
    expect(canvas.isConnected).toBe(true)
    unmount()

    expect(cancelAnimationFrameMock).toHaveBeenCalledWith(2)
    expect(resizeMocks.observers[0].disconnect).toHaveBeenCalledTimes(1)
    expect(threeMocks.controls[0].dispose).toHaveBeenCalledTimes(1)
    expect(texture.dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.geometries[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.materials[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].renderLists.dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].forceContextLoss).toHaveBeenCalledTimes(1)
    expect(canvas.isConnected).toBe(false)
  })

  it('disposes a texture that arrives after unmount without reporting readiness', () => {
    const { props, unmount } = renderViewer()
    const lateLoad = threeMocks.textureLoads[0].onLoad
    const texture = createTexture()

    unmount()
    lateLoad(texture)

    expect(texture.dispose).toHaveBeenCalledTimes(1)
    expect(props.onReady).not.toHaveBeenCalled()
  })

  it('ignores a load error that arrives after unmount', () => {
    const { props, unmount } = renderViewer()
    const lateError = threeMocks.textureLoads[0].onError

    unmount()
    lateError()

    expect(props.onError).not.toHaveBeenCalled()
  })

  it('fully cleans up the old scene when a lifecycle prop changes', () => {
    const onReady = vi.fn()
    const onError = vi.fn()
    const view = renderViewer({ onReady, onError })
    const firstCanvas = threeMocks.renderers[0].domElement

    view.rerender(
      <PanoramaViewer src="/next.png" yaw={0} pitch={0} onReady={onReady} onError={onError} />,
    )

    expect(threeMocks.renderers).toHaveLength(2)
    expect(firstCanvas.isConnected).toBe(false)
    expect(threeMocks.controls[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.geometries[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.materials[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].dispose).toHaveBeenCalledTimes(1)
    expect(resizeMocks.observers[0].disconnect).toHaveBeenCalledTimes(1)
    expect(threeMocks.textureLoads[1].src).toBe('/next.png')
  })

  it('reports a Japanese initialization error when WebGL creation fails', () => {
    threeMocks.failures.renderer = true
    const onError = vi.fn()

    expect(() => renderViewer({ onError })).not.toThrow()

    expect(onError).toHaveBeenCalledWith('3Dビューを初期化できませんでした。')
    expect(threeMocks.renderers).toHaveLength(0)
  })

  it('cleans partial resources when initialization fails after canvas creation', () => {
    threeMocks.failures.resizeObserver = true
    const onError = vi.fn()

    expect(() => renderViewer({ onError })).not.toThrow()

    expect(onError).toHaveBeenCalledWith('3Dビューを初期化できませんでした。')
    expect(threeMocks.controls[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.geometries[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.materials[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].renderLists.dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].dispose).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].forceContextLoss).toHaveBeenCalledTimes(1)
    expect(threeMocks.renderers[0].domElement.isConnected).toBe(false)

    const lateTexture = createTexture()
    threeMocks.textureLoads[0].onLoad(lateTexture)
    expect(lateTexture.dispose).toHaveBeenCalledTimes(1)
  })
})
