import type { CanvasItem } from "./continuous-canvas"
import type { indexGraph, layoutNetwork } from "./network-layout"

export type Viewport = { x: number; y: number; zoom: number }
export type Position = { x: number; y: number }
type Scene = ReturnType<typeof layoutNetwork>
type Graph = ReturnType<typeof indexGraph>

export function screen(p: Position, view: Viewport) {
  return { x: p.x * view.zoom + view.x, y: p.y * view.zoom + view.y }
}

export function nearest(
  scene: Scene,
  view: Viewport,
  pointer: Position,
  radius: number
) {
  let best = -1
  let limit = radius * radius
  for (const p of scene.points) {
    const d =
      (p.x * view.zoom + view.x - pointer.x) ** 2 +
      (p.y * view.zoom + view.y - pointer.y) ** 2
    if (d < limit) {
      best = p.index
      limit = d
    }
  }
  return best
}

const palette = [
  "#42dbcb",
  "#9c91ff",
  "#ff9d67",
  "#5bb6ff",
  "#eb85bd",
  "#c1dd63",
  "#f3c35f",
  "#64d2ff",
]
export function networkColors(items: readonly CanvasItem[]) {
  const groups = new Map<string, string>()
  return items.map(({ category = "Other" }) => {
    if (!groups.has(category))
      groups.set(category, palette[groups.size % palette.length])
    return groups.get(category)!
  })
}

// Project only the visible neighbourhood. Edges retain their original indices
// so a node can travel to its new position even if its rank changes.
export function paintNetwork(
  canvas: HTMLCanvasElement,
  scene: Scene,
  graph: Graph,
  items: readonly CanvasItem[],
  colors: string[],
  view: Viewport,
  selected: number,
  hover: number,
  root: number | null,
  previous?: Map<number, Position>,
  progress = 1
) {
  const ctx = canvas.getContext("2d")!
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const positions = new Map<number, Position>()
  const origin = root === null ? undefined : previous?.get(root)
  for (const point of scene.points) {
    const dest = screen(point, view)
    const start = previous?.get(point.index) ?? origin
    positions.set(
      point.index,
      start && progress < 1
        ? {
            x: start.x + (dest.x - start.x) * progress,
            y: start.y + (dest.y - start.y) * progress,
          }
        : dest
    )
  }
  const local = root !== null || positions.size <= 50
  const focus = hover >= 0 ? hover : selected
  const adjacent = new Set(graph.neighbors[focus])
  const theme = getComputedStyle(canvas)
  const paper = theme.backgroundColor
  const ink = theme.color
  const scale =
    Math.sqrt(view.zoom) * (local ? 1 : Math.min(1, Math.max(0.65, w / 880)))
  const radius = (i: number) =>
    i === root
      ? 10
      : i === focus
        ? 7
        : Math.min(
            local ? 7 : 4,
            (local ? 2.8 : positions.size > 2000 ? 0.65 : 1.4) +
              Math.sqrt(graph.neighbors[i].length) * (local ? 0.46 : 0.23)
          ) * scale
  const occupied: { x: number; y: number; w: number; h: number }[] = []
  const primary = new Set([focus, selected, root ?? -1])
  // Reserve each local node before labelling links and neighbours.
  function reserve(i: number, p: Position) {
    const r = radius(i)
    occupied.push({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
  }
  for (const i of primary) {
    const point = positions.get(i)
    if (point) reserve(i, point)
  }
  function label(
    name: string,
    x: number,
    y: number,
    color: string,
    prominent: boolean
  ) {
    const font = prominent ? 12 : 11
    ctx.font = (prominent ? "600 " : "500 ") + font + "px system-ui"
    const width = ctx.measureText(name).width + 14
    const height = prominent ? 24 : 20
    const left = x - width / 2,
      top = y - height / 2
    if (
      left < 1 ||
      left + width > w - 1 ||
      top < 1 ||
      top + height > h - 1 ||
      occupied.some(
        (b) =>
          left < b.x + b.w + 3 &&
          left + width > b.x - 3 &&
          top < b.y + b.h + 3 &&
          top + height > b.y - 3
      )
    )
      return false
    occupied.push({ x: left, y: top, w: width, h: height })
    ctx.beginPath()
    ctx.roundRect(left, top, width, height, 6)
    ctx.fillStyle = paper
    ctx.globalAlpha = 0.93
    ctx.fill()
    if (prominent) {
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.52
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = prominent ? color : ink
    ctx.fillText(name, x, y)
    return true
  }

  // Draw faint inter-group links first, then raise the selected connections.
  for (const [a, b] of scene.edges) {
    const p = positions.get(a)!,
      q = positions.get(b)!
    if (
      (p.x < 0 && q.x < 0) ||
      (p.x > w && q.x > w) ||
      (p.y < 0 && q.y < 0) ||
      (p.y > h && q.y > h)
    )
      continue
    const cross = colors[a] !== colors[b]
    ctx.globalAlpha =
      progress *
      (local ? 0.31 : cross ? 0.15 : positions.size > 2000 ? 0.105 : 0.26)
    ctx.strokeStyle = colors[a]
    ctx.lineWidth = local ? 1 : 0.75
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    if (cross && !local) {
      ctx.quadraticCurveTo(
        (p.x + q.x) / 2 + (p.y - q.y) * 0.13,
        (p.y + q.y) / 2 + (q.x - p.x) * 0.13,
        q.x,
        q.y
      )
    } else ctx.lineTo(q.x, q.y)
    ctx.stroke()
  }
  const target = positions.get(focus)
  if (target) {
    ctx.strokeStyle = colors[focus]
    ctx.globalAlpha = 0.8 * progress
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (const i of adjacent) {
      const other = positions.get(i)
      if (other) {
        ctx.moveTo(target.x, target.y)
        ctx.lineTo(other.x, other.y)
      }
    }
    ctx.stroke()
  }
  for (const [i, p] of positions) {
    if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) continue
    const strong = i === focus || i === root || i === selected
    const r = radius(i)
    ctx.globalAlpha = strong
      ? 1
      : adjacent.has(i)
        ? 0.98
        : progress * (local ? 0.85 : 0.75)
    ctx.fillStyle = colors[i]
    if (strong) {
      ctx.strokeStyle = colors[i]
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowColor = colors[i]
      ctx.shadowBlur = 14
    }
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
    if (strong) {
      ctx.shadowBlur = 0
      ctx.fillStyle = paper
      ctx.beginPath()
      ctx.arc(p.x, p.y, r * 0.42, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  if (progress < 0.7) return positions
  function nodeLabel(i: number, strong: boolean) {
    const p = positions.get(i)
    if (!p) return
    const offset = radius(i) + (strong ? 21 : 15)
    for (const sign of [-1, 1]) {
      if (label(items[i].title, p.x, p.y + offset * sign, colors[i], strong))
        return
    }
  }
  primary.forEach((i) => nodeLabel(i, true))
  if (local) {
    for (const [i, p] of positions) if (!primary.has(i)) reserve(i, p)
  }
  if (!local && view.zoom < 1.6 && scene.groups && scene.groups.length <= 40) {
    for (const group of scene.groups) {
      const p = screen(group, view)
      const i = nearest(scene, view, p, Infinity)
      const direction = p.y < h / 2 ? -1 : 1
      for (const offset of [36, 56, -36, -56]) {
        if (
          label(group.category, p.x, p.y + offset * direction, colors[i], true)
        )
          break
      }
    }
  } else {
    let count = 0
    const max = Math.min(48, Math.floor((w * h) / 11000))
    for (const i of new Set([...adjacent, ...positions.keys()])) {
      if (primary.has(i)) continue
      const p = positions.get(i)
      if (!p || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
      const before = occupied.length
      nodeLabel(i, false)
      if (occupied.length > before && ++count >= max) break
    }
  }
  return positions
}
