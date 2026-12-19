import { useEffect, useRef, type PointerEvent } from 'react'
import { GlassSurface } from '../src'
import './lens.css'

export interface LensProps {
  text: string
  label: string
  className?: string
}

/**
 * Movable liquid-glass lens. Move the pointer across the stage and the lens follows it;
 * it can also be focused and moved with the arrow keys (Home recenters).
 */
export function Lens({ text, label, className }: LensProps) {
  const stage = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLElement>(null)
  const pos = useRef({ x: 0, y: 0 })
  const goal = useRef({ x: 0, y: 0 })
  const frame = useRef<number | null>(null)

  const clamp = (x: number, y: number) => {
    const box = stage.current
    const lens = surface.current
    if (!box || !lens) return { x: 0, y: 0 }
    const limitX = Math.max(0, box.clientWidth / 2 - lens.offsetWidth / 2 - 10)
    const limitY = Math.max(0, box.clientHeight / 2 - lens.offsetHeight / 2 - 10)
    return { x: Math.max(-limitX, Math.min(limitX, x)), y: Math.max(-limitY, Math.min(limitY, y)) }
  }

  const draw = () => {
    const lens = surface.current
    if (lens) lens.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`
  }

  const settle = (x: number, y: number) => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current)
      frame.current = null
    }
    pos.current = clamp(x, y)
    goal.current = { ...pos.current }
    draw()
  }

  const animate = () => {
    frame.current = null
    const dx = goal.current.x - pos.current.x
    const dy = goal.current.y - pos.current.y
    if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
      pos.current = { ...goal.current }
      draw()
      return
    }
    pos.current = { x: pos.current.x + dx * 0.22, y: pos.current.y + dy * 0.22 }
    draw()
    frame.current = requestAnimationFrame(animate)
  }

  useEffect(() => {
    const box = stage.current!
    const observer = new ResizeObserver(() => {
      const next = clamp(pos.current.x, pos.current.y)
      pos.current = next
      goal.current = { ...next }
      draw()
    })
    observer.observe(box)
    draw()
    return () => {
      observer.disconnect()
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [])

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    goal.current = clamp(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2)
    if (frame.current === null) frame.current = requestAnimationFrame(animate)
  }

  return (
    <div ref={stage} className={'demo-lens-stage' + (className ? ' ' + className : '')} onPointerMove={follow}>
      <div className="demo-lens-text" aria-hidden="true">
        {text}
      </div>
      <GlassSurface
        ref={surface}
        tabIndex={0}
        role="group"
        aria-label={label}
        onKeyDown={(event) => {
          const p = pos.current
          const step = event.shiftKey ? 36 : 12
          if (event.key === 'Home') settle(0, 0)
          else if (event.key === 'ArrowRight') settle(p.x + step, p.y)
          else if (event.key === 'ArrowLeft') settle(p.x - step, p.y)
          else if (event.key === 'ArrowUp') settle(p.x, p.y - step)
          else if (event.key === 'ArrowDown') settle(p.x, p.y + step)
          else return
          event.preventDefault()
        }}
        radius={999}
        blur={1}
        refraction={60}
        bezel={36}
        tint="rgba(255,255,255,0.04)"
        className="demo-lens"
      />
    </div>
  )
}
