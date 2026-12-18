import assert from "node:assert/strict"
import test from "node:test"
import { bindClock } from "./lib/clock.ts"

test("date, midnight, visibility, cleanup and invalid zones", context => {
  const timers = context.mock.timers
  timers.enable({ apis: ["Date", "setTimeout"], now: Date.parse("2026-03-10T22:59:58Z") })
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: () => ({ dataset: {} }),
  })
  const time = { ownerDocument: doc, replaceChildren(...children) { this.children = children } }
  const stop = bindClock(time, { timeZone: "Europe/Copenhagen", locale: "en-GB" })
  const [day, , hour] = time.children
  assert.match(day.textContent, /10 Mar 2026/)
  assert.equal(hour.textContent, "23:59")
  timers.tick(2000)
  assert.equal(hour.textContent, "00:00")
  assert.equal(time.dateTime, "2026-03-10T23:00:00.000Z")
  assert.match(day.textContent, /11 Mar 2026/)
  doc.hidden = true
  doc.dispatchEvent(new Event("visibilitychange"))
  timers.tick(120000)
  assert.equal(hour.textContent, "00:00")
  doc.hidden = false
  doc.dispatchEvent(new Event("visibilitychange"))
  assert.equal(hour.textContent, "00:02")
  stop()
  timers.tick(60000)
  doc.dispatchEvent(new Event("visibilitychange"))
  assert.equal(hour.textContent, "00:02")
  assert.throws(() => bindClock(time, { timeZone: "Not/AZone" }), RangeError)
})
