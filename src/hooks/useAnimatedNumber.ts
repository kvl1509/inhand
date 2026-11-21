import { useEffect, useRef, useState } from 'react'

/** Smoothly tweens to `target`. Respects prefers-reduced-motion. */
export function useAnimatedNumber(target: number, duration = 450) {
  const [value, setValue] = useState(target)
  const valueRef = useRef(target)

  useEffect(() => {
    const from = valueRef.current
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = ms === 0 ? 1 : Math.min(1, (now - start) / ms)
      const v = from + (target - from) * (1 - Math.pow(1 - p, 3))
      valueRef.current = v
      setValue(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])

  return value
}
