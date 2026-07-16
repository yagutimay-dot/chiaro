interface StillImageViewerProps {
  src: string
  alt: string
  onLoad: () => void
  onError: () => void
}

export function StillImageViewer({ src, alt, onLoad, onError }: StillImageViewerProps) {
  return (
    <img
      className="still-viewer"
      src={src}
      alt={alt}
      onLoad={onLoad}
      onError={onError}
    />
  )
}
