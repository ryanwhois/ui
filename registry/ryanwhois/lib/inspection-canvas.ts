/** Host coordinates are CSS pixels. The caller owns backing-store scaling. */
export type Bounds = { x: number; y: number; width: number; height: number }
export type Point = { x: number; y: number }
export type TargetShape = "Ring" | "Brackets" | "Crosshair"
export type MaybePoint = Point | null

export function intersect(a: Bounds, b: Bounds): Bounds | null {
  const x = Math.max(a.x, b.x),
    y = Math.max(a.y, b.y)
  const width = Math.min(a.x + a.width, b.x + b.width) - x
  const height = Math.min(a.y + a.height, b.y + b.height) - y
  return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0
    ? { x, y, width, height }
    : null
}
export function dragBounds(a: Point, b: Point, limit: Bounds): Bounds | null {
  return intersect(
    {
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    },
    limit,
  )
}
/** Map points between rectangles without rounding. Pass the rendered content rectangle, excluding letterboxing. */
export function projectPoint(p: Point, from: Bounds, to: Bounds): Point {
  if (
    !intersect(from, from) ||
    !intersect(to, to) ||
    ![p.x, p.y].every(Number.isFinite)
  )
    throw new RangeError("Expected finite coordinates and positive bounds")
  return {
    x: to.x + ((p.x - from.x) * to.width) / from.width,
    y: to.y + ((p.y - from.y) * to.height) / from.height,
  }
}
/** Draw each contiguous run independently. Null and non-finite samples break the path. */
export function traceSignal(
  g: CanvasRenderingContext2D,
  samples: readonly MaybePoint[],
  ink: string,
  baseline?: number,
) {
  g.save()
  try {
    g.strokeStyle = ink
    g.fillStyle = ink
    g.lineWidth = 1.6
    g.lineJoin = "round"
    g.setLineDash([])
    let count = 0
    let start: Point | null = null,
      last: Point | null = null
    function end() {
      if (!start || !last) return
      if (count === 1) {
        g.beginPath()
        g.arc(last.x, last.y, 2, 0, Math.PI * 2)
        g.fill()
      } else {
        g.stroke()
        if (baseline !== undefined) {
          g.lineTo(last.x, baseline)
          g.lineTo(start.x, baseline)
          g.closePath()
          const alpha = g.globalAlpha
          g.globalAlpha *= 0.12
          g.fill()
          g.globalAlpha = alpha
        }
      }
      count = 0
      start = last = null
    }
    for (const p of samples) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
        end()
        continue
      }
      if (!start) {
        start = p
        g.beginPath()
        g.moveTo(p.x, p.y)
      } else g.lineTo(p.x, p.y)
      count++
      last = p
    }
    end()
  } finally {
    g.restore()
  }
}
export function drawTarget(
  g: CanvasRenderingContext2D,
  p: Point,
  r: number,
  shape: TargetShape,
  ink: string,
  dashed = false,
) {
  if (![p.x, p.y, r].every(Number.isFinite) || r <= 0) return
  g.save()
  try {
    g.translate(p.x, p.y)
    g.lineCap = "butt"
    const path = new Path2D()
    if (shape === "Ring") path.arc(0, 0, r, 0, 2 * Math.PI)
    for (const a of [-1, 1]) {
      if (shape === "Brackets")
        for (const b of [-1, 1]) {
          path.moveTo(a * 0.5 * r, b * r)
          path.lineTo(a * r, b * r)
          path.lineTo(a * r, b * 0.5 * r)
        }
      const u = shape === "Crosshair" ? 4 : r * 0.78
      path.moveTo(a * u, 0)
      path.lineTo(a * (r + 6), 0)
      path.moveTo(0, a * u)
      path.lineTo(0, a * (r + 6))
    }
    g.setLineDash(dashed ? [4, 3] : [])
    g.lineWidth = 3.35
    g.strokeStyle = "#08111a99"
    g.stroke(path)
    g.lineWidth = 1.5
    g.strokeStyle = ink
    g.stroke(path)
    g.beginPath()
    g.arc(0, 0, 2.4, 0, Math.PI * 2)
    g.fillStyle = ink
    g.fill()
    g.lineWidth = 1
    g.strokeStyle = "#0009"
    g.stroke()
  } finally {
    g.restore()
  }
}
