import assert from "node:assert/strict"
import test from "node:test"
import { layoutCards } from "./ui/continuous-layout.ts"

const views = ["cluster", "orbit", "grid", "list"]

test("overview uses distinct arrangements and preserves input order", () => {
  const overview = (view) => layoutCards(view, 9, 1150, 640, -1, 0)
  const [cluster, orbit, grid, list] = views.map(overview)
  for (const [first] of [cluster, orbit]) {
    assert.equal(first.x + first.width / 2, 575)
    assert.equal(first.y + first.height / 2, 320)
  }
  assert.notEqual(cluster[0].y, cluster[1].y)
  assert.ok(orbit[1].y < orbit[0].y && orbit[3].x > orbit[0].x)
  assert.equal(grid[0].y, grid[1].y)
  assert.equal(grid[0].x, grid[3].x)
  assert.ok(list.every((card, i) => !i || card.y > list[i - 1].y))
})

test("desktop previews fit and interpolate from the resting card", () => {
  for (const view of views) {
    for (let i = 0; i < 9; i++) {
      const layout = (strength) => layoutCards(view, 9, 1150, 640, i, strength)
      const [base, half, full] = [0, 0.5, 1].map(layout)
      assert.equal(full[i].height, 254)
      assert.ok(full[i].width >= 320)
      for (const [j, card] of full.entries()) {
        for (const key of ["x", "y", "width", "height"]) {
          const midpoint = (base[j][key] + card[key]) / 2
          assert.ok(Math.abs(midpoint - half[j][key]) < 1e-6)
        }
        assert.ok(card.x + card.width <= 1150)
        if (view !== "list") assert.ok(card.y + card.height <= 640)
      }
    }
  }
})

test("all cards remain separated and reachable on a pannable surface", () => {
  for (const view of views) {
    for (const [width, height] of [
      [0, 0],
      [300, 480],
      [375, 640],
      [800, 420],
      [1150, 640],
    ]) {
      for (const count of [1, 2, 3, 8, 9, 22]) {
        for (let i = 0; i < count; i++) {
          for (const strength of [0, 0.3, 1]) {
            const frames = layoutCards(view, count, width, height, i, strength)
            assert.equal(frames.length, count)
            for (const [j, a] of frames.entries()) {
              assert.ok(
                a.x >= 0 && a.y >= 0 && a.width >= 140 && a.height >= 56
              )
              for (const b of frames.slice(j + 1)) {
                assert.ok(
                  a.x + a.width < b.x ||
                    b.x + b.width < a.x ||
                    a.y + a.height < b.y ||
                    b.y + b.height < a.y,
                  [view, width, height, count, i, strength].join(" ")
                )
              }
            }
          }
        }
      }
    }
  }
})

test("removing the focused item or clearing the canvas resets the lens", () => {
  for (const view of views) {
    assert.deepEqual(layoutCards(view, 0, 375, 640, 0, 1), [])
    assert.deepEqual(
      layoutCards(view, 5, 375, 640, 5, 1),
      layoutCards(view, 5, 375, 640, -1, 0)
    )
  }
})
