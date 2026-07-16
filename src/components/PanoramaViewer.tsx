import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export interface PanoramaViewerProps {
  src: string
  yaw: number
  pitch: number
  onReady: () => void
  onError: (message: string) => void
}

export function PanoramaViewer({ src, yaw, pitch, onReady, onError }: PanoramaViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const disposeBeforeDomRemovalRef = useRef<() => void>(() => {})

  // React removes host DOM before passive-effect cleanup on unmount. Release the
  // WebGL context during layout cleanup so the canvas is still connected.
  useLayoutEffect(() => () => {
    disposeBeforeDomRemovalRef.current()
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let cleaned = false
    let frame = 0
    let texture: THREE.Texture | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let geometry: THREE.SphereGeometry | null = null
    let material: THREE.MeshBasicMaterial | null = null
    let controls: OrbitControls | null = null
    let observer: ResizeObserver | null = null

    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      disposed = true
      if (frame !== 0) cancelAnimationFrame(frame)
      observer?.disconnect()
      controls?.dispose()
      texture?.dispose()
      geometry?.dispose()
      material?.dispose()
      renderer?.renderLists.dispose()
      renderer?.dispose()
      renderer?.forceContextLoss()
      renderer?.domElement.remove()
    }

    try {
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 1100)
      const cosPitch = Math.cos(pitch)
      const directionX = cosPitch * Math.sin(yaw)
      const directionY = Math.sin(pitch)
      const directionZ = -cosPitch * Math.cos(yaw)
      camera.position.set(-directionX * 0.01, -directionY * 0.01, -directionZ * 0.01)

      const createdRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
      renderer = createdRenderer
      createdRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      host.appendChild(createdRenderer.domElement)

      const createdGeometry = new THREE.SphereGeometry(100, 64, 40)
      geometry = createdGeometry
      createdGeometry.scale(-1, 1, 1)
      const createdMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff })
      material = createdMaterial
      scene.add(new THREE.Mesh(createdGeometry, createdMaterial))

      const createdControls = new OrbitControls(camera, createdRenderer.domElement)
      controls = createdControls
      createdControls.enablePan = false
      createdControls.enableZoom = true
      createdControls.enableDamping = true
      createdControls.dampingFactor = 0.06
      createdControls.minDistance = 0.01
      createdControls.maxDistance = 20
      createdControls.target.set(0, 0, 0)
      createdControls.update()

      new THREE.TextureLoader().load(
        src,
        (loaded) => {
          if (disposed) {
            loaded.dispose()
            return
          }

          loaded.colorSpace = THREE.SRGBColorSpace
          texture = loaded
          createdMaterial.map = loaded
          createdMaterial.needsUpdate = true
          onReady()
        },
        undefined,
        () => {
          if (!disposed) onError('パノラマ画像を読み込めませんでした。')
        },
      )

      const createdObserver = new ResizeObserver(([entry]) => {
        if (!entry) return

        const { width, height } = entry.contentRect
        if (width <= 0 || height <= 0) return

        camera.aspect = width / height
        camera.updateProjectionMatrix()
        createdRenderer.setSize(width, height, false)
      })
      observer = createdObserver
      createdObserver.observe(host)

      const render = () => {
        if (disposed) return
        createdControls.update()
        createdRenderer.render(scene, camera)
        frame = requestAnimationFrame(render)
      }
      render()

      const release = () => {
        cleanup()
        if (disposeBeforeDomRemovalRef.current === release) {
          disposeBeforeDomRemovalRef.current = () => {}
        }
      }
      disposeBeforeDomRemovalRef.current = release
      return release
    } catch {
      cleanup()
      onError('3Dビューを初期化できませんでした。')
      return
    }
  }, [src, yaw, pitch, onReady, onError])

  return (
    <div
      ref={hostRef}
      className="panorama-host"
      role="img"
      aria-label="リビング・ダイニングの360度パノラマ"
    />
  )
}
