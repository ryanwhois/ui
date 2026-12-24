export type Layout = "cluster" | "orbit" | "grid" | "list"
export type Frame = { x: number; y: number; width: number; height: number }

const gap = 12
const minWidth = 140

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

// Split each axis at the focal card. Translate each side as a unit so that
// making room for the preview cannot cause its neighbours to collide.
function expand(
  frames: Frame[],
  active: Frame,
  width: number,
  height: number,
  strength: number
) {
  const growX = Math.max(0, Math.min(320, width - gap * 2) - active.width)
  const growY = Math.max(0, Math.min(254, height - gap * 2) - active.height)
  let left = 0
  let right = 0
  let up = 0
  let down = 0
  let minX = active.x - growX / 2
  let minY = active.y - growY / 2
  let maxX = minX + active.width + growX
  let maxY = minY + active.height + growY

  for (const card of frames) {
    if (card === active) continue
    const dx = card.x - active.x
    const dy = card.y - active.y
    const xStep = card.width + gap
    const yStep = card.height + gap
    // Keep the original separating axis throughout the interpolation.
    if (Math.abs(dx) / xStep > Math.abs(dy) / yStep) {
      const shift = xStep + growX / 2 - Math.abs(dx)
      if (dx < 0) left = Math.max(left, shift)
      else right = Math.max(right, shift)
    } else {
      const shift = yStep + growY / 2 - Math.abs(dy)
      if (dy < 0) up = Math.max(up, shift)
      else down = Math.max(down, shift)
    }
  }

  for (const card of frames) {
    if (card === active) continue
    // Paired points on the ellipse may align to within a fraction of a pixel.
    const dx = Math.round(card.x - active.x)
    const dy = Math.round(card.y - active.y)
    const x = card.x + (dx < 0 ? -left : dx > 0 ? right : 0)
    const y = card.y + (dy < 0 ? -up : dy > 0 ? down : 0)
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x + card.width)
    maxY = Math.max(maxY, y + card.height)
    card.x += (x - card.x) * strength
    card.y += (y - card.y) * strength
  }
  active.x -= (growX * strength) / 2
  active.y -= (growY * strength) / 2
  active.width += growX * strength
  active.height += growY * strength

  // Use any spare margin before extending the pannable surface.
  const shiftX = clamp(0, gap - minX, Math.max(-growX / 2, width - gap - maxX))
  const shiftY = clamp(0, gap - minY, Math.max(-growY / 2, height - gap - maxY))
  for (const card of frames) {
    card.x += shiftX * strength
    card.y += shiftY * strength
  }
}

function orbit(count: number, width: number, height: number) {
  // Adjacent points on the unit circle are one chord apart. Scaling
  // by sqrt(2)/chord keeps them separated on at least one axis.
  const n = count - 1
  const radius = Math.max(Math.SQRT2, Math.SQRT1_2 / Math.sin(Math.PI / n))
  const available = (width - gap) / (radius * 2 + 1) - gap
  const h = 88
  if (available < minWidth) {
    // Fold a wide ellipse into two tracks running clockwise around item 0.
    const w = clamp((width - gap) / 2 - gap, minWidth, 200)
    const pitch = Math.min(width - w - gap * 2, w + 54)
    const x = (width - w) / 2
    const y = Math.max((height - h) / 2, gap + Math.ceil(n / 4) * (h + gap))
    return Array.from({ length: count }, (_, i) => {
      const right = i <= n / 2
      const step = (right ? i - 1 : n - i) - Math.ceil(n / 4)
      return {
        x: x + (i ? (right ? pitch : -pitch) / 2 : 0),
        y: y + (i ? (step < 0 ? step : step + 1) * (h + gap) : 0),
        width: w,
        height: h,
      }
    })
  }
  const w = Math.min(available, 200)
  const rx = Math.max(
    radius * (w + gap),
    Math.min(440, (width - w - 60) / 2 - gap)
  )
  const ry = Math.max(radius * (h + gap), Math.min(214, (height - h) / 2 - gap))
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * (i - 1)) / n
    return {
      x: (width - w) / 2 + (i ? Math.sin(angle) * rx : 0),
      y: Math.max((height - h) / 2, ry + gap) - (i ? Math.cos(angle) * ry : 0),
      width: w,
      height: h,
    }
  })
}

function rowsOfCards(
  layout: Layout,
  count: number,
  width: number,
  height: number
) {
  const list = layout === "list"
  const cluster = layout === "cluster"
  const columns = list
    ? 1
    : clamp(
        Math.ceil(Math.sqrt(count)),
        1,
        Math.floor((width - gap) / (minWidth + gap))
      )
  const rows = Math.ceil(count / columns)
  const w = clamp((width - gap) / columns - gap, minWidth, list ? 620 : 200)
  const h = list ? clamp((height - gap) / rows - gap, 56, 76) : 88
  const dx = clamp(
    (width - w - gap * 2) / Math.max(1, columns - 1),
    w + gap,
    cluster ? 334 : w + 24
  )
  const dy = clamp(
    (height - h - gap * 2) / Math.max(1, rows - 1),
    h + gap,
    cluster ? 166 : h + (list ? gap : 24)
  )
  const staggerX =
    cluster && columns > 1
      ? Math.min(
          45,
          (dx - w - gap) / 2,
          Math.max(0, (width - w - dx * (columns - 1)) / 2 - gap)
        )
      : 0
  const staggerY =
    cluster && columns > 1
      ? Math.min(
          48,
          (dy - h - gap) / 2,
          Math.max(0, (height - h - dy * (rows - 1)) / 2 - gap)
        )
      : 0

  return Array.from({ length: count }, (_, i) => {
    const slot = cluster ? (i + Math.floor(count / 2)) % count : i
    const col = slot % columns
    const row = Math.floor(slot / columns)
    const rowSize = Math.min(columns, count - row * columns)
    return {
      x:
        (width - w - dx * (rowSize - 1)) / 2 +
        col * dx +
        staggerX * Math.sin((row - 1) * 2),
      y:
        Math.max(gap + staggerY, (height - h - dy * (rows - 1)) / 2) +
        row * dy +
        staggerY * Math.sin((col + row - 2) * 2),
      width: w,
      height: h,
    }
  })
}

/** Top-left CSS pixels in input order. Dense layouts may exceed the viewport. */
export function layoutCards(
  layout: Layout,
  count: number,
  width: number,
  height: number,
  focus: number,
  strength: number
): Frame[] {
  if (count < 1) return []
  width = Math.max(minWidth + gap * 2, width)
  const frames =
    layout === "orbit" && count > 2 && width >= 2 * minWidth + 3 * gap
      ? orbit(count, width, height)
      : rowsOfCards(layout, count, width, height)
  if (frames[focus] && strength > 0) {
    expand(frames, frames[focus], width, height, Math.min(strength, 1))
  }
  return frames
}
