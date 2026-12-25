export type Vertex = {
  id: string
  category?: string
  related?: readonly string[]
}

type Edge = [number, number]
type Point = { x: number; y: number; index: number }
type Network = {
  points: Point[]
  edges: Edge[]
  groups?: { category: string; x: number; y: number }[]
}

/** Keep original item indices in both directions, including after a re-centre. */
export function indexGraph(items: readonly Vertex[]) {
  const byId = new Map(items.map(({ id }, index) => [id, index]))
  const links = items.map(({ related }, index) => {
    const targets = new Set<number>()
    for (const id of related ?? []) {
      const target = byId.get(id)
      if (target !== undefined && target !== index) targets.add(target)
    }
    return targets
  })
  // Preserve the item's own link order ahead of incoming-only links.
  links.forEach((targets, index) => {
    for (const target of targets) links[target].add(index)
  })
  const neighbors = links.map((targets) => [...targets])
  const edges: Edge[] = []
  neighbors.forEach((targets, index) => {
    for (const target of targets)
      if (index < target) edges.push([index, target])
  })
  return { byId, neighbors, edges }
}

type Graph = ReturnType<typeof indexGraph>
const turn = Math.PI * 2
const goldenAngle = Math.PI * (3 - Math.sqrt(5))

// Allocate area by group size, splitting along the longer axis. Each island
// gets a disjoint rectangle before the final smooth distortion of the map.
type Island = { category: string; members: number[]; weight: number }

function overview(
  items: readonly Vertex[],
  graph: Graph,
  width: number,
  height: number
): Network {
  const categories = new Map<string, number[]>()
  items.forEach((item, index) => {
    const name = item.category || "Other"
    if (!categories.has(name)) categories.set(name, [])
    categories.get(name)!.push(index)
  })
  const islands = Array.from(categories, ([category, members]) => ({
    category,
    members,
    weight: Math.pow(members.length, 0.8),
  }))
  const points: Point[] = []
  const groups: NonNullable<Network["groups"]> = []

  function place(island: Island, x: number, y: number, w: number, h: number) {
    const { category, members } = island
    const phase = groups.length * goldenAngle
    const hub = members.reduce((best, i) =>
      graph.neighbors[i].length > graph.neighbors[best].length ? i : best
    )
    // A golden-angle spiral provides even spacing without a force simulation.
    // Order samples by bearing so consecutive records form local communities.
    const samples = members.map((_, i) => {
      const angle = (i * goldenAngle + phase) % turn
      const radius =
        (Math.sqrt(i) + 0.16 * Math.sin(i * 1.65)) / Math.sqrt(members.length)
      const r =
        radius *
        (0.418 +
          0.035 * Math.sin(angle * 3 + phase) +
          0.02 * Math.cos(angle * 5 - phase))
      return { angle, x: r * Math.cos(angle), y: r * Math.sin(angle) }
    })
    const origin = samples.shift()!
    samples.sort((a, b) => a.angle - b.angle)
    let cursor = 0
    let sumX = 0
    let sumY = 0
    for (const index of members) {
      const offset = index === hub ? origin : samples[cursor++]
      const u = x + w * (0.5 + offset.x)
      const v = y + h * (0.5 + offset.y)
      const px =
        u +
        width *
          0.03 *
          Math.sin((turn * v) / (height || 1)) *
          Math.sin((Math.PI * u) / (width || 1))
      const py =
        v +
        height *
          0.065 *
          Math.cos((turn * 1.65 * u) / (width || 1)) *
          Math.sin((Math.PI * v) / (height || 1))
      points[index] = { index, x: px, y: py }
      sumX += px
      sumY += py
    }
    groups.push({
      category,
      x: sumX / members.length,
      y: sumY / members.length,
    })
  }

  function divide(list: Island[], x: number, y: number, w: number, h: number) {
    if (list.length === 1) return place(list[0], x, y, w, h)
    const total = list.reduce((sum, island) => sum + island.weight, 0)
    let cut = 1
    let left = list[0].weight
    while (cut < list.length - 1 && left + list[cut].weight / 2 < total / 2) {
      left += list[cut++].weight
    }
    const dx = w >= h ? (w * left) / total : 0
    const dy = w >= h ? 0 : (h * left) / total
    divide(list.slice(0, cut), x, y, dx || w, dy || h)
    divide(list.slice(cut), x + dx, y + dy, w - dx, h - dy)
  }
  const padX = Math.min(42, width * 0.06)
  const padY = Math.min(32, height * 0.06)
  if (islands.length)
    divide(islands, padX, padY, width - 2 * padX, height - 2 * padY)
  return { points, edges: graph.edges, groups }
}

const limit = 80

/** Sample each parent in turn, so a busy interchange can't hide every other branch. */
function neighborhood(
  graph: Graph,
  root: number,
  width: number,
  height: number
): Network {
  const seen = new Set([root])
  const levels: number[][] = [[root]]
  while (
    seen.size < limit &&
    (levels.length <= 2 || (levels.length === 3 && seen.size < 24))
  ) {
    const parents = levels[levels.length - 1]
    const branches = parents.map(() => [] as number[])
    const before = seen.size
    for (let k = 0; seen.size < limit; k++) {
      let done = true
      for (let i = 0; i < parents.length; i++) {
        const target = graph.neighbors[parents[i]][k]
        if (target === undefined) continue
        done = false
        if (seen.has(target)) continue
        seen.add(target)
        branches[i].push(target)
        if (seen.size === limit) break
      }
      if (done) break
    }
    if (seen.size === before) break
    levels.push(branches.flat())
  }
  const points: Point[] = [{ index: root, x: width / 2, y: height / 2 }]
  // Spread dense layers over several rings. Use the same angular order
  // as the parents to keep siblings near one another.
  const rings = levels.slice(1).flatMap((level) => {
    const count = Math.ceil(level.length / 44)
    return Array.from({ length: count }, (_, i) =>
      level.filter((_, j) => j % count === i)
    )
  })
  const rx = width / 2 - Math.min(width * 0.13, 78)
  const ry = height / 2 - Math.min(height * 0.11, 52)
  // Compensate for compression around the narrow ends of an ellipse.
  const skew = (0.45 * (rx - ry)) / (rx + ry || 1)
  rings.forEach((ring, k) => {
    ring.forEach((index, i) => {
      const theta =
        (turn * (i + 0.5)) / ring.length - Math.PI / 2 + root * goldenAngle
      const angle = theta + skew * Math.sin(theta * 2)
      const radius =
        (k + 1.4 + 0.12 * Math.sin(index * goldenAngle)) / (rings.length + 0.52)
      points.push({
        index,
        x: width / 2 + rx * radius * Math.cos(angle),
        y: height / 2 + ry * radius * Math.sin(angle),
      })
    })
  })
  const edges: Edge[] = []
  for (const index of seen) {
    for (const target of graph.neighbors[index]) {
      if (index < target && seen.has(target)) edges.push([index, target])
    }
  }
  return { points, edges }
}

export function layoutNetwork(
  items: readonly Vertex[],
  graph: Graph,
  root: number | null,
  width: number,
  height: number
): Network {
  if (root !== null && graph.neighbors[root])
    return neighborhood(graph, root, width, height)
  return overview(items, graph, width, height)
}
