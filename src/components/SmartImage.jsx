import { useEffect, useMemo, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { candidateUrls } from '../utils/media.js'

// Drop-in replacement for <img> for anything that points into public/media.
// If the file isn't found under the exact name/extension written in the
// lesson data, it silently steps through the other common formats
// (png/jpg/jpeg/webp/avif/gif/svg, upper- and lower-case) before giving up —
// see utils/media.js. On total failure it shows a small "broken image" icon
// instead of the browser's default broken-image glyph, and calls `onFailed`
// (optional) so a parent that keeps its own failed-state can still react.
export default function SmartImage({ src, alt = '', className = '', onFailed, ...rest }) {
  const candidates = useMemo(() => candidateUrls(src, 'image'), [src])
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setIndex(0)
    setFailed(false)
  }, [src])

  if (!src || failed || candidates.length === 0) {
    return <ImageOff className="w-8 h-8 text-gray-300 mx-auto" aria-hidden="true" />
  }

  return (
    <img
      {...rest}
      src={candidates[index]}
      alt={alt}
      className={className}
      onError={() => {
        if (index + 1 < candidates.length) {
          setIndex(index + 1)
        } else {
          setFailed(true)
          onFailed?.()
        }
      }}
    />
  )
}
