import assert from "node:assert/strict"
import test from "node:test"
import { rail, software } from "./networks.ts"

for (const [name, nodes, count] of [
  ["rail", rail, 1200],
  ["software", software, 4096],
]) {
  test(name + " has unique searchable nodes and navigable links", () => {
    assert.equal(nodes.length, count)
    const byId = new Map(nodes.map((node) => [node.id, node]))
    assert.equal(byId.size, count)
    assert.equal(new Set(nodes.map((node) => node.title)).size, count)
    assert.equal(new Set(nodes.map((node) => node.category)).size, 8)
    for (const node of nodes) {
      assert.ok(node.related.length >= 4)
      assert.equal(new Set(node.related).size, node.related.length)
      assert.ok(
        node.metrics.every((m) => Number.isFinite(m.value) && m.value >= 0)
      )
      assert.ok(
        node.summary && node.detail && !node.detail.includes("undefined")
      )
      for (const id of node.related) {
        assert.notEqual(id, node.id)
        assert.ok(byId.get(id)?.related.includes(node.id))
      }
    }
  })

  test(name + " supports repeated exploration from the first hub", () => {
    const byId = new Map(nodes.map((node) => [node.id, node]))
    const root = nodes[0]
    const direct = new Set(root.related)
    assert.ok(direct.size > 20)
    const reachable = new Set([root.id])
    for (const id of reachable) {
      for (const child of byId.get(id).related) reachable.add(child)
    }
    assert.equal(reachable.size, count)
    for (const id of direct) {
      assert.ok(
        byId
          .get(id)
          .related.some((child) => child !== root.id && !direct.has(child))
      )
    }
  })
}
