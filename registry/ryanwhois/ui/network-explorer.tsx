"use client"

import * as React from "react"

import type { CanvasItem, ContinuousCanvasProps } from "./continuous-canvas"
import { indexGraph, layoutNetwork } from "./network-layout"
import {
  nearest,
  networkColors,
  paintNetwork,
  screen,
  type Position,
  type Viewport,
} from "./network-map"

const home = { x: 0, y: 0, zoom: 1 }
const gap = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Position, b: Position) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
})
const icons = {
  back: "M19 12H5m6-6-6 6 6 6",
  forward: "M5 12h14m-6-6 6 6-6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  reset: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  cards: "M4 4h7v7H4zM14 4h6v7h-6zM4 14h7v6H4zM14 14h6v6h-6z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  centre:
    "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM2 12h4m12 0h4M12 2v4m0 12v4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  next: "m9 6 6 6-6 6",
}
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  )
}

type Location = {
  root: string | null
  selected: string
  view: Viewport
  cards: boolean
}
type Props = ContinuousCanvasProps & {
  renderCards: (
    items: readonly CanvasItem[],
    enter: (id: string) => void,
    toggle: () => void
  ) => React.ReactNode
}
const btn =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md p-2 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40"
const strip = "flex items-center rounded-lg border border-border bg-card p-1"
const subtle = "text-xs text-muted-foreground"

export function NetworkExplorer({
  items,
  heading,
  className = "",
  defaultLayout,
  defaultFocusId,
  "aria-label": label = "Network",
  renderCards,
}: Props) {
  const graph = React.useMemo(() => indexGraph(items), [items])
  const colors = React.useMemo(() => networkColors(items), [items])
  const initial =
    items[
      defaultFocusId === undefined ? 0 : (graph.byId.get(defaultFocusId) ?? 0)
    ].id
  const [location, setLocation] = React.useState<Location>({
    root: null,
    selected: initial,
    view: home,
    cards: defaultLayout !== "network",
  })
  // Both fingers may send pointer events before React commits a render.
  // Accumulate their movement synchronously in the same coordinate system.
  const camera = React.useRef(home)
  const [past, setPast] = React.useState<Location[]>([])
  const [future, setFuture] = React.useState<Location[]>([])
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const [hover, setHover] = React.useState(-1)
  const [query, setQuery] = React.useState("")
  const [result, setResult] = React.useState(0)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const positions = React.useRef(new Map<number, Position>())
  const lastRoot = React.useRef<number | null>(null)
  const pointers = React.useRef(new Map<number, Position>())
  const dragged = React.useRef(false)
  const locked = React.useRef(false)
  const lastWheel = React.useRef(0)
  const wheelLocked = React.useRef(false)
  const panel = React.useRef<HTMLDivElement>(null)
  const { width, height } = size
  const { view, cards } = location
  const root =
    location.root === null ? null : (graph.byId.get(location.root) ?? null)
  const selected = graph.byId.get(location.selected) ?? root ?? 0
  const item = items[selected]
  const scene = React.useMemo(
    () => layoutNetwork(items, graph, root, width, height),
    [items, graph, root, width, height]
  )
  const adjacent = graph.neighbors[selected]
  const results = React.useMemo(() => {
    const text = query.trim().toLowerCase()
    return text
      ? items.filter((i) => i.title.toLowerCase().includes(text)).slice(0, 8)
      : []
  }, [query, items])

  React.useLayoutEffect(() => {
    const node = canvas.current
    if (!node) return
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    resize.observe(node)
    return () => resize.disconnect()
  }, [cards])

  React.useLayoutEffect(() => {
    const node = canvas.current
    if (!node || !width || !height) return
    const previous = positions.current
    const animate =
      lastRoot.current !== root &&
      previous.size &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    lastRoot.current = root
    const start = performance.now()
    let frame: number
    function draw(now: number) {
      const t = animate
        ? 1 - Math.pow(1 - Math.min(1, Math.max(0, now - start) / 380), 3)
        : 1
      positions.current = paintNetwork(
        node!,
        scene,
        graph,
        items,
        colors,
        view,
        selected,
        hover,
        root,
        previous,
        t
      )
      if (t < 1) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [
    scene,
    view,
    selected,
    hover,
    root,
    items,
    graph,
    colors,
    width,
    height,
    cards,
  ])

  React.useEffect(() => {
    panel.current?.scrollTo(0, 0)
  }, [selected, root])

  function navigate(next: Location) {
    camera.current = next.view
    setLocation(next)
    setHover(-1)
    setQuery("")
    setResult(0)
    if (pointers.current.size) locked.current = true
  }
  function visit(id: string | null) {
    if (id !== location.root || cards) {
      setPast((p) => [...p.slice(-99), location])
      setFuture([])
    }
    navigate({ root: id, selected: id ?? initial, view: home, cards: false })
  }
  function step(back: boolean) {
    const stack = back ? past : future
    if (!stack.length) return
    const pop = back ? setPast : setFuture
    const push = back ? setFuture : setPast
    pop(stack.slice(0, -1))
    push((s) => [...s, location])
    navigate(stack[stack.length - 1])
  }
  function select(index: number) {
    if (index >= 0) {
      setHover(-1)
      setLocation((s) => ({ ...s, selected: items[index].id }))
    }
  }
  function toggle() {
    navigate({ ...location, cards: !cards })
  }
  function pan(x: number, y: number, zoom: number) {
    const bound = (n: number, extent: number) =>
      Math.max((0.5 - zoom) * extent, Math.min(n, extent / 2))
    const next = { zoom, x: bound(x, width), y: bound(y, height) }
    camera.current = next
    setLocation((s) => ({ ...s, view: next }))
  }
  function zoomBy(factor: number, from?: Position, to = from) {
    const view = camera.current
    const point = scene.points.find((p) => p.index === selected)
    const anchor =
      from ?? (point ? screen(point, view) : { x: width / 2, y: height / 2 })
    const dest = to ?? { x: width / 2, y: height / 2 }
    const candidate = from ? nearest(scene, view, from, 48) : selected
    const target = candidate < 0 ? selected : candidate
    if (factor > 1 && view.zoom * factor >= 3 && target !== root) {
      visit(items[target].id)
      return true
    }
    const zoom = Math.max(0.65, Math.min(3, view.zoom * factor))
    pan(
      dest.x - ((anchor.x - view.x) * zoom) / view.zoom,
      dest.y - ((anchor.y - view.y) * zoom) / view.zoom,
      zoom
    )
    return false
  }
  function local(e: { clientX: number; clientY: number }) {
    const rect = canvas.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  React.useEffect(() => {
    const node = canvas.current
    if (!node) return
    function wheel(event: WheelEvent) {
      event.preventDefault()
      // Ignore the inertia of the gesture that already opened a graph.
      const now = performance.now()
      if (now - lastWheel.current > 170 || event.deltaY > 0)
        wheelLocked.current = false
      lastWheel.current = now
      if (wheelLocked.current) return
      const delta =
        event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1)
      if (
        zoomBy(
          Math.exp(Math.max(-0.45, Math.min(0.45, -delta * 0.0025))),
          local(event)
        )
      )
        wheelLocked.current = true
    }
    node.addEventListener("wheel", wheel, { passive: false })
    return () => node.removeEventListener("wheel", wheel)
  })
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = local(e)
    const tracked = pointers.current
    const before = tracked.get(e.pointerId)
    if (!before) {
      if (e.pointerType === "mouse") setHover(nearest(scene, view, p, 13))
      return
    }
    if (locked.current || (!dragged.current && gap(p, before) < 5)) return
    dragged.current = true
    const other = [...tracked].find(([id]) => id !== e.pointerId)?.[1]
    tracked.set(e.pointerId, p)
    if (other)
      zoomBy(
        gap(p, other) / Math.max(1, gap(before, other)),
        midpoint(before, other),
        midpoint(p, other)
      )
    else
      pan(
        camera.current.x + p.x - before.x,
        camera.current.y + p.y - before.y,
        camera.current.zoom
      )
  }

  if (cards) {
    // Limit expensive DOM cards to the local neighbourhood on large networks.
    const subset =
      scene.points.length > 100 && defaultLayout === "network"
        ? layoutNetwork(items, graph, selected, width, height)
        : scene
    const visible =
      root === null && (items.length <= 100 || defaultLayout !== "network")
        ? items
        : subset.points.map((p) => items[p.index])
    return renderCards(visible, visit, toggle)
  }

  const related = adjacent.map((i) => items[i])
  const current = root === null ? null : items[root]
  const previous = past[past.length - 1]
  const previousItem = previous?.root
    ? items[graph.byId.get(previous.root) ?? -1]
    : null
  const summary =
    scene.points.length.toLocaleString() +
    (scene.points.length === 1 ? " node" : " nodes") +
    " · " +
    scene.edges.length.toLocaleString() +
    (scene.edges.length === 1 ? " link" : " links")
  const inspect = hover >= 0 ? items[hover] : undefined
  const focus = () => canvas.current?.focus({ preventScroll: true })
  const jump = (id: string) => {
    visit(id)
    focus()
  }
  return (
    <section
      aria-label={label}
      className={
        "@container flex min-h-96 flex-col bg-background text-foreground " +
        className
      }
    >
      <header className="relative z-20 flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3 @3xl:px-6">
        {heading}
        <div
          className="relative order-last w-full @3xl:order-none @3xl:ml-auto @3xl:w-64"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setQuery("")
              setResult(0)
            }
          }}
        >
          <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Search nodes"
              placeholder="Search nodes"
              className="h-9 min-w-0 flex-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setResult(0)
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("")
                  focus()
                }
                if (!results.length) return
                if (e.key === "Enter")
                  jump(results[result]?.id ?? results[0].id)
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault()
                  const next =
                    (result +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      results.length) %
                    results.length
                  setResult(next)
                  e.currentTarget
                    .closest("header")
                    ?.querySelectorAll("[data-result]")
                    [next]?.scrollIntoView({ block: "nearest" })
                }
              }}
            />
          </label>
          {query.trim() && (
            <div className="absolute inset-x-0 top-full mt-2 max-h-72 overflow-auto rounded-lg border border-border bg-card p-1 shadow-xl">
              <span className="sr-only" aria-live="polite">
                {results[result]?.title ?? "No matching nodes"}
              </span>
              {!results.length && (
                <p className="p-3 text-sm">No matching nodes</p>
              )}
              {results.map((r, i) => (
                <button
                  type="button"
                  data-result=""
                  className={
                    btn +
                    " flex w-full justify-start " +
                    (result === i ? "bg-muted" : "")
                  }
                  key={r.id}
                  onClick={() => jump(r.id)}
                >
                  <span className="truncate">{r.title}</span>
                  <span className="ml-auto">
                    <Icon name="centre" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          className={
            btn + " ml-auto border border-border bg-card px-3 @3xl:ml-0"
          }
          aria-label="Cards"
          title="View cards"
          onClick={toggle}
        >
          <Icon name="cards" />
          <span className="hidden @lg:inline">Cards</span>
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <nav
            aria-label="Graph history"
            className="flex items-center gap-1 px-3 pt-3 @lg:px-5"
          >
            <button
              type="button"
              className={btn}
              aria-label="Back"
              title="Back"
              onClick={() => step(true)}
              disabled={!past.length}
            >
              <Icon name="back" />
            </button>
            <button
              type="button"
              className={btn}
              aria-label="Forward"
              title="Forward"
              onClick={() => step(false)}
              disabled={!future.length}
            >
              <Icon name="forward" />
            </button>
            <button type="button" className={btn} onClick={() => visit(null)}>
              Overview
            </button>
            {previousItem && (
              <span className="hidden items-center gap-1 text-muted-foreground @5xl:flex">
                <Icon name="next" />
                <button
                  type="button"
                  onClick={() => step(true)}
                  className={btn}
                >
                  {previousItem.title}
                </button>
              </span>
            )}
            {current && (
              <>
                <Icon name="next" />
                <span
                  aria-live="polite"
                  className="truncate px-1 text-sm font-medium text-primary"
                >
                  {current.title}
                </span>
              </>
            )}
            <span className="ml-auto hidden shrink-0 font-mono text-xs text-muted-foreground @4xl:block">
              {summary}
            </span>
          </nav>
          <div className="relative min-h-0 flex-1">
            <canvas
              data-network=""
              data-root={current?.id ?? ""}
              data-count={scene.points.length}
              className={
                "absolute inset-0 h-full w-full touch-none bg-background text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring " +
                (inspect
                  ? "cursor-pointer"
                  : "cursor-grab active:cursor-grabbing")
              }
              aria-label={
                summary +
                ". Use arrow keys to select a node and Enter to centre it."
              }
              tabIndex={0}
              ref={canvas}
              onPointerDown={(e) => {
                if (e.button !== 0 || pointers.current.size >= 2) return
                if (!pointers.current.size) {
                  dragged.current = false
                  locked.current = false
                }
                e.currentTarget.setPointerCapture(e.pointerId)
                pointers.current.set(e.pointerId, local(e))
                if (pointers.current.size > 1) dragged.current = true
              }}
              onPointerMove={move}
              onPointerUp={(e) => {
                if (pointers.current.delete(e.pointerId) && !dragged.current)
                  select(
                    nearest(
                      scene,
                      view,
                      local(e),
                      e.pointerType === "touch" ? 24 : 15
                    )
                  )
              }}
              onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
              onPointerLeave={() => setHover(-1)}
              onDoubleClick={(e) => {
                const i = nearest(scene, view, local(e), 20)
                if (i >= 0) visit(items[i].id)
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") step(true)
                if (e.key === "Enter") visit(item.id)
                if (e.key === "+" || e.key === "=") zoomBy(1.4)
                if (e.key === "-") zoomBy(1 / 1.4)
                if (e.key.startsWith("Arrow")) {
                  e.preventDefault()
                  const i = scene.points.findIndex((p) => p.index === selected)
                  const delta =
                    e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1
                  select(
                    scene.points[
                      (i + delta + scene.points.length) % scene.points.length
                    ].index
                  )
                }
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-4 pb-3 @3xl:px-6 @3xl:pb-5">
            <div className={subtle}>
              <span className="hidden @4xl:inline">
                Drag to pan · Zoom to 300% to centre a node
              </span>
              <span className="@4xl:hidden">
                {summary}
                <br />
                Zoom to 300% to centre
              </span>
            </div>
            <div className={strip}>
              <button
                type="button"
                className={btn}
                onClick={() => zoomBy(1 / 1.4)}
                aria-label="Zoom out"
                disabled={view.zoom <= 0.65}
              >
                <Icon name="minus" />
              </button>
              <span className="w-12 text-center font-mono text-xs">
                {Math.round(view.zoom * 100)}%
              </span>
              <button
                type="button"
                className={btn}
                onClick={() => zoomBy(1.4)}
                aria-label="Zoom in"
                disabled={view.zoom >= 3 && root === selected}
              >
                <Icon name="plus" />
              </button>
              <button
                type="button"
                className={btn + " border-l border-border"}
                title="Reset view"
                aria-label="Reset view"
                onClick={() => navigate({ ...location, view: home })}
              >
                <Icon name="reset" />
              </button>
            </div>
          </div>
        </div>
        <aside
          ref={panel}
          aria-label="Node inspector"
          className="max-h-[30%] overflow-y-auto overscroll-contain border-t border-border bg-card @3xl:max-h-none @3xl:w-72 @3xl:border-t-0 @3xl:border-l @5xl:w-80"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 @3xl:block @3xl:space-y-5 @3xl:p-6">
            <div className="min-w-0 flex-1 space-y-2" aria-live="polite">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: colors[selected] }}
                />
                {item.category ?? "Node"}
              </div>
              <h2 className="text-lg font-semibold tracking-tight wrap-anywhere @3xl:text-2xl">
                {item.title}
              </h2>
            </div>
            <div className="order-last w-full space-y-4">
              {item.artwork && (
                <div className="mx-auto hidden size-24 @3xl:block">
                  {item.artwork}
                </div>
              )}
              {item.summary && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              )}
              {item.metrics?.length ? (
                <dl className="grid gap-3 text-sm">
                  {item.metrics.map((m) => (
                    <div key={m.label} className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{m.label}</dt>
                      <dd className="font-mono">
                        {m.value.toLocaleString()} {m.unit}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {item.detail && (
                <details
                  key={item.id}
                  className="text-sm leading-relaxed text-muted-foreground"
                >
                  <summary className="mb-1 cursor-pointer text-foreground">
                    Details
                  </summary>
                  {item.detail}
                </details>
              )}
            </div>
            {root === selected ? (
              <span className="flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2.5 text-sm font-medium text-primary">
                <Icon name="centre" />
                Current centre
              </span>
            ) : (
              <button
                type="button"
                className={
                  btn +
                  " bg-primary px-3 py-2.5 text-primary-foreground hover:bg-primary/85 @3xl:w-full"
                }
                onClick={() => jump(item.id)}
              >
                <Icon name="centre" />
                Centre on node
              </button>
            )}
          </div>
          <div className="border-t border-border p-4 @3xl:p-6">
            <h3 className="mb-3 flex items-center justify-between text-sm font-medium">
              Direct connections{" "}
              <span className={subtle}>{related.length}</span>
            </h3>
            {related.map((other, i) => (
              <button
                type="button"
                key={other.id}
                onClick={() => jump(other.id)}
                onPointerEnter={() => setHover(adjacent[i])}
                onPointerLeave={() => setHover(-1)}
                className={
                  btn + " -mx-2 flex w-full py-2.5 text-left font-normal"
                }
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: colors[adjacent[i]] }}
                />
                <span className="min-w-0 flex-1 truncate">{other.title}</span>
                <span className="text-muted-foreground">
                  <Icon name="forward" />
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}
