import assert from "node:assert/strict"
import test from "node:test"
import { indexGraph, layoutNetwork } from "./ui/network-layout.ts"

test("index skips self, duplicate and absent links and adds reverse links", () => {
  const items = [
    { id: "a", related: ["a", "missing", "b", "b"] },
    { id: "b", related: ["c"] },
    { id: "c", related: ["b"] },
    { id: "isolated" },
  ]
  const graph = indexGraph(items)
  assert.equal(graph.byId.get("c"), 2)
  assert.deepEqual(graph.neighbors, [[1], [2, 0], [1], []])
  assert.deepEqual(graph.edges, [
    [0, 1],
    [1, 2],
  ])
  assert.deepEqual(layoutNetwork(items, graph, 3, 200, 400), {
    points: [{ index: 3, x: 100, y: 200 }],
    edges: [],
  })
})

function checkGeometry({ points, edges }, width, height) {
  const ids = new Set(points.map((p) => p.index))
  assert.equal(ids.size, points.length)
  for (const { x, y } of points) {
    assert.ok(x >= 0 && x <= width && y >= 0 && y <= height)
  }
  for (const [a, b] of edges) assert.ok(a < b && ids.has(a) && ids.has(b))
}

test("re-centering retains global indices and reveals new branches", () => {
  const items = Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    related: [String(i + 1)],
  }))
  const graph = indexGraph(items)
  const first = layoutNetwork(items, graph, 0, 500, 500)
  const next = layoutNetwork(items, graph, 3, 500, 500)
  assert.deepEqual(first.edges, [
    [0, 1],
    [1, 2],
    [2, 3],
  ])
  assert.deepEqual(next.points[0], { index: 3, x: 250, y: 250 })
  assert.deepEqual(
    next.points.map((p) => p.index).sort(),
    [0, 1, 2, 3, 4, 5, 6]
  )
  assert.equal(next.edges.length, 6)
  checkGeometry(next, 500, 500)
})

test("overview handles empty and unmeasured canvases and reports category centroids", () => {
  assert.deepEqual(layoutNetwork([], indexGraph([]), null, 0, 0), {
    points: [],
    edges: [],
    groups: [],
  })
  const items = [
    { id: "a" },
    { id: "b", category: "A" },
    { id: "c", category: "A" },
  ]
  const graph = indexGraph(items)
  checkGeometry(layoutNetwork(items, graph, null, 0, 0), 0, 0)
  const { points, groups } = layoutNetwork(items, graph, null, 600, 400)
  const [a, b, c] = points
  assert.deepEqual(groups, [
    { category: "Other", x: a.x, y: a.y },
    { category: "A", x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 },
  ])
})

test("a dense overview is deterministic and local views stay bounded", (t) => {
  const count = 5000
  const items = Array.from({ length: count }, (_, i) => ({
    id: String(i),
    category: String(i % 8),
    related: [1, 3, 8, 15, 32, 55, 128, 256].map((n) =>
      String((i + n) % count)
    ),
  }))
  const start = performance.now()
  const graph = indexGraph(items)
  const all = layoutNetwork(items, graph, null, 1200, 640)
  t.diagnostic(
    "5,000 nodes, 40,000 edges indexed and laid out in " +
      (performance.now() - start).toFixed(1) +
      " ms"
  )
  assert.equal(all.points.length, count)
  assert.equal(all.edges.length, 40000)
  assert.equal(all.groups.length, 8)
  checkGeometry(all, 1200, 640)
  assert.deepEqual(
    layoutNetwork(items, graph, null, 1200, 640).points,
    all.points
  )
  for (const [w, h] of [
    [1200, 640],
    [360, 580],
  ]) {
    const local = layoutNetwork(items, graph, 4096, w, h)
    assert.equal(local.points.length, 80)
    assert.deepEqual(local.points[0], { index: 4096, x: w / 2, y: h / 2 })
    checkGeometry(local, w, h)
    for (const a of local.points) {
      for (const b of local.points) {
        if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 10)
      }
    }
  }
})
