"use client"

import * as React from "react"

import { NetworkExplorer } from "./network-explorer"
import { layoutCards, type Frame, type Layout } from "./continuous-layout"

export interface CanvasItem {
  id: string
  title: string
  category?: string
  artwork?: React.ReactNode
  summary?: string
  metrics?: readonly { label: string; value: number; unit?: string }[]
  related?: readonly string[]
  detail?: React.ReactNode
}

export interface ContinuousCanvasProps {
  items: readonly CanvasItem[]
  /** Title, logo or dataset selector above the canvas. */
  heading?: React.ReactNode
  "aria-label"?: string
  className?: string
  defaultLayout?: Layout | "network"
  defaultFocusId?: string
}

const views = {
  cluster:
    "M8 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-9 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 6l8 3m-6 7 6-5M6 7l2 9",
  orbit:
    "M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM9 3.5A9 9 0 1 0 16 4m0 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M4 5h.5M4 12h.5M4 19h.5M9 5h11M9 12h11M9 19h11",
}
const icons = {
  ...views,
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  fit: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  open: "M6 18 18 6M7 6h11v11",
  back: "M20 12H4m7-7-7 7 7 7",
}
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  )
}

type Point = { x: number; y: number }
type Camera = Point & { zoom: number }
const home = { x: 0, y: 0, zoom: 1 }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const center = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
})
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, max))

function project(box: Frame, camera: Camera): Frame {
  return {
    x: box.x * camera.zoom + camera.x,
    y: box.y * camera.zoom + camera.y,
    width: box.width * camera.zoom,
    height: box.height * camera.zoom,
  }
}

function Metrics({ item, maxima, limit }: CardContent & { limit?: number }) {
  return (
    <span className="grid gap-2 text-xs">
      {item.metrics?.slice(0, limit).map(({ label, value, unit }) => {
        const max = maxima.get(label) || 1
        return (
          <span
            key={label}
            className={
              "grid items-center gap-2 " +
              (limit
                ? "grid-cols-[minmax(0,1fr)_26%_6.2rem]"
                : "grid-cols-[minmax(0,1fr)_20%_32%]")
            }
          >
            <span
              className={
                limit
                  ? "truncate text-muted-foreground"
                  : "wrap-anywhere text-muted-foreground"
              }
            >
              {label}
            </span>
            <span
              aria-hidden="true"
              className="h-1 overflow-hidden rounded-full bg-muted"
            >
              <span
                className="block h-full bg-primary"
                style={{ width: clamp((value / max) * 100, 0, 100) + "%" }}
              />
            </span>
            <span className="text-right font-mono tabular-nums wrap-anywhere">
              {value.toLocaleString()} {unit}
            </span>
          </span>
        )
      })}
    </span>
  )
}

const control =
  "inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40"
const group =
  "flex items-center gap-0.5 rounded-lg border border-border bg-card p-1 text-muted-foreground shadow-sm"

export function ContinuousCanvas(props: ContinuousCanvasProps) {
  const { items, defaultLayout } = props
  const layout = defaultLayout === "network" ? "cluster" : defaultLayout
  if (
    items.length &&
    (defaultLayout === "network" || items.some((item) => item.related?.length))
  ) {
    return (
      <NetworkExplorer
        {...props}
        renderCards={(visible, enter, toggle) => (
          <CardCanvas
            {...props}
            defaultLayout={layout}
            items={visible}
            enter={enter}
            toggle={toggle}
          />
        )}
      />
    )
  }
  return <CardCanvas {...props} defaultLayout={layout} />
}

function CardCanvas({
  enter,
  toggle,
  items,
  heading,
  className = "",
  "aria-label": label = "Continuous canvas",
  defaultLayout = "cluster",
  defaultFocusId,
}: ContinuousCanvasProps & {
  defaultLayout?: Layout
  enter?: (id: string) => void
  toggle?: () => void
}) {
  const surface = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const origin = React.useRef<HTMLButtonElement | null>(null)
  const buttons = React.useRef(new Map<string, HTMLButtonElement>())
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const [layout, setLayout] = React.useState(defaultLayout)
  const [sort, setSort] = React.useState("")
  const [lens, setLens] = React.useState<{
    id?: string
    strength: number
    hover?: boolean
  }>()
  const [openId, setOpenId] = React.useState<string>()
  const [camera, setCamera] = React.useState(home)
  const [dragging, setDragging] = React.useState(false)
  const pointers = React.useRef(new Map<number, Point>())
  const moved = React.useRef(false)
  const hint = React.useId()
  const { width, height } = size
  const centre = { x: width / 2, y: height / 2 }

  React.useEffect(() => {
    let lastWidth = 0
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setSize({ width: contentRect.width, height: contentRect.height })
      if (lastWidth !== contentRect.width) setCamera(home)
      lastWidth = contentRect.width
    })
    observer.observe(surface.current!)
    return () => observer.disconnect()
  }, [])

  const ranked = layout === "list" || layout === "grid"
  const ordered = React.useMemo(() => {
    const score = (a: CanvasItem) =>
      a.metrics?.find((m) => m.label === sort)?.value ?? -Infinity
    return ranked && sort
      ? [...items].sort((a, b) => score(b) - score(a))
      : items
  }, [items, ranked, sort])
  const active = ordered.find((item) => item.id === openId)
  const focusedId = lens ? lens.id : defaultFocusId
  const strength = lens?.strength ?? 1
  const focus = ordered.findIndex((item) => item.id === focusedId)
  const base = React.useMemo(
    () => layoutCards(layout, items.length, width, height, -1, 0),
    [layout, items.length, width, height]
  )
  const expanded = React.useMemo(
    () =>
      focus < 0
        ? base
        : layoutCards(layout, items.length, width, height, focus, strength),
    [base, layout, items.length, width, height, focus, strength]
  )
  // A default preview should never hide the other cards on a small screen.
  const fits = expanded.every(
    (r) => r.x + r.width <= width && r.y + r.height <= height
  )
  const preview = !lens && !fits ? -1 : focus
  const frames = preview < 0 ? base : expanded
  // Near a viewport edge, slide the group just enough to expose the
  // preview. Leave the camera untouched so moving away reverses the shift.
  const projected = frames.map((box) => project(box, camera))
  const hovered = projected[preview]
  if (hovered && lens?.hover && !dragging && camera.zoom === 1) {
    const dx = clamp(hovered.x, 0, width - hovered.width) - hovered.x
    const dy = clamp(hovered.y, 0, height - hovered.height) - hovered.y
    for (const frame of projected) {
      frame.x += dx
      frame.y += dy
    }
  }
  const indices = React.useMemo(
    () => new Map(ordered.map((item, i) => [item.id, i])),
    [ordered]
  )

  // Keep the detail view in the same card. Restore the original button even
  // after following multiple related items.
  React.useLayoutEffect(() => {
    if (active) {
      back.current?.focus({ preventScroll: true })
    } else if (origin.current) {
      const target = origin.current.isConnected
        ? origin.current
        : surface.current
      target?.focus({ preventScroll: true })
      origin.current = null
      setOpenId(undefined)
    }
  }, [active?.id])

  function show(id: string) {
    origin.current ??= buttons.current.get(id) ?? null
    setOpenId(id)
  }

  function reset(restoreFocus = false) {
    setCamera(home)
    setLens(restoreFocus ? undefined : { strength: 0 })
  }

  function bound(next: Camera) {
    const right = Math.max(width, ...frames.map((f) => f.x + f.width))
    const bottom = Math.max(height, ...frames.map((f) => f.y + f.height))
    return {
      ...next,
      x: clamp(next.x, width / 2 - right * next.zoom, width / 2),
      y: clamp(next.y, height / 2 - bottom * next.zoom, height / 2),
    }
  }

  // Preserve the world point beneath the mouse or the two-finger midpoint.
  function zoomBy(factor: number, from = centre, to = from) {
    const target = projected.findIndex(
      (r) =>
        from.x >= r.x &&
        from.x <= r.x + r.width &&
        from.y >= r.y &&
        from.y <= r.y + r.height
    )
    const anchor = target >= 0 ? target : preview
    if (enter && factor > 1 && camera.zoom * factor >= 3 && anchor >= 0) {
      enter(ordered[anchor].id)
      return
    }
    if (
      camera.zoom >= 2.95 &&
      factor > 1 &&
      target >= 0 &&
      !pointers.current.size
    ) {
      show(ordered[target].id)
      return
    }
    setCamera((current) => {
      const zoom = clamp(current.zoom * factor, 0.65, 3)
      return bound({
        zoom,
        x: to.x - ((from.x - current.x) * zoom) / current.zoom,
        y: to.y - ((from.y - current.y) * zoom) / current.zoom,
      })
    })
  }

  React.useEffect(() => {
    const node = surface.current!
    function wheel(event: WheelEvent) {
      if (!items.length || event.ctrlKey) return
      if (active) {
        const panel = back.current?.closest("[data-detail]")
        if (
          panel &&
          event.deltaY > 0 &&
          panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1 &&
          camera.zoom === 3
        ) {
          event.preventDefault()
          setOpenId(undefined)
          zoomBy(0.8)
        }
        return
      }
      event.preventDefault()
      const rect = node.getBoundingClientRect()
      const delta =
        event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1)
      zoomBy(Math.exp(clamp(-delta * 0.002, -0.4, 0.4)), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      })
    }
    node.addEventListener("wheel", wheel, { passive: false })
    return () => node.removeEventListener("wheel", wheel)
  })

  function point(e: React.PointerEvent): Point {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (active) return
    const p = point(e)
    const tracked = pointers.current
    const previous = tracked.get(e.pointerId)
    if (previous) {
      if (!moved.current && distance(p, previous) < 5) return
      moved.current = true
      if (lens?.hover) setLens({ ...lens, hover: false })
      setDragging(true)
      e.currentTarget.setPointerCapture(e.pointerId)
      const other = [...tracked].find(([id]) => id !== e.pointerId)?.[1]
      tracked.set(e.pointerId, p)
      if (other) {
        zoomBy(
          distance(p, other) / Math.max(1, distance(previous, other)),
          center(previous, other),
          center(p, other)
        )
      } else {
        setCamera((c) =>
          bound({ ...c, x: c.x + p.x - previous.x, y: c.y + p.y - previous.y })
        )
      }
      return
    }
    if (e.pointerType !== "mouse" || tracked.size || e.buttons) return

    // Measure against the resting positions so displacement doesn't feed back
    // into the lens. Keep it open while exploring the enlarged surface.
    if (
      preview >= 0 &&
      strength === 1 &&
      buttons.current.get(focusedId!)?.contains(e.target as Node)
    )
      return
    let nearest = -1
    let closest = 0
    base.forEach((box, i) => {
      const r = project(box, camera)
      const dx = Math.max(0, Math.abs(p.x - r.x - r.width / 2) - r.width / 2)
      const dy = Math.max(0, Math.abs(p.y - r.y - r.height / 2) - r.height / 2)
      const amount = 1 - Math.hypot(dx, dy) / 70
      if (amount > closest) {
        nearest = i
        closest = amount
      }
    })
    const hit = (e.target as Element).closest("button")?.dataset.card
    const id = hit ?? ordered[nearest]?.id
    const amount = hit ? 1 : closest
    if (id !== focusedId || amount !== strength)
      setLens({ id, strength: amount, hover: true })
  }

  function release(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId)
    if (!pointers.current.size) setDragging(false)
  }

  function reveal(i: number) {
    const box = layoutCards(layout, items.length, width, height, i, 1)[i]
    const rect = project(box, camera)
    setLens({ id: ordered[i].id, strength: 1 })
    if (
      rect.x < 0 ||
      rect.y < 0 ||
      rect.x + rect.width > width ||
      rect.y + rect.height > height
    ) {
      setCamera(
        bound({
          ...camera,
          x: centre.x - (box.x + box.width / 2) * camera.zoom,
          y: centre.y - (box.y + box.height / 2) * camera.zoom,
        })
      )
    }
  }

  const motion = dragging
    ? ""
    : "motion-safe:transition-[transform,width,height,opacity,border-color] motion-safe:duration-300 motion-safe:ease-out"
  const maxima = React.useMemo(() => {
    const result = new Map<string, number>()
    for (const item of items) {
      for (const { label, value } of item.metrics ?? [])
        result.set(label, Math.max(result.get(label) ?? 0, value))
    }
    return result
  }, [items])
  const sortKeys = [...maxima.keys()]
  const focal = ordered[preview]
  const controls = (
    <div role="group" aria-label="Layout" className={group}>
      {(Object.keys(views) as Layout[]).map((view) => {
        const name = view[0].toUpperCase() + view.slice(1)
        return (
          <button
            key={view}
            type="button"
            className={
              control +
              " px-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground @3xl:px-4"
            }
            title={name}
            aria-label={name}
            aria-pressed={layout === view}
            onClick={() => {
              setOpenId(undefined)
              origin.current = null
              setLayout(view)
              reset()
            }}
          >
            <Icon name={view} />
            <span className="hidden @3xl:inline">{name}</span>
          </button>
        )
      })}
    </div>
  )
  return (
    <section
      aria-label={label}
      className={
        "@container flex min-h-96 flex-col overflow-clip bg-background text-foreground " +
        className
      }
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (active) setOpenId(undefined)
          else {
            reset()
            surface.current?.focus({ preventScroll: true })
          }
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-3 py-3 @3xl:px-7">
        {heading}
        <div className="flex items-center gap-2">
          {toggle && (
            <button
              className={control + " border border-border px-3"}
              type="button"
              onClick={toggle}
            >
              Graph
            </button>
          )}
          {controls}
        </div>
      </div>
      <div
        ref={surface}
        tabIndex={-1}
        aria-label={active?.title ?? label}
        role="group"
        aria-describedby={active ? undefined : hint}
        className={
          "relative isolate min-h-0 flex-1 overflow-clip outline-none " +
          (active
            ? ""
            : dragging
              ? "touch-none cursor-grabbing"
              : "touch-none cursor-grab select-none")
        }
        onLostPointerCapture={(e) => {
          if (e.currentTarget === e.target) release(e)
        }}
        onPointerDown={(e) => {
          if (active || e.button !== 0 || pointers.current.size >= 2) return
          if (!pointers.current.size) moved.current = false
          pointers.current.set(e.pointerId, point(e))
          if (pointers.current.size > 1) moved.current = true
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) release(e)
          if (!active && e.pointerType === "mouse" && !e.buttons)
            setLens({ id: undefined, strength: 0 })
        }}
      >
        {!items.length && (
          <p className="grid h-full place-items-center text-muted-foreground">
            No items
          </p>
        )}
        {!active &&
          !ranked &&
          focal?.related?.map((id) => {
            const dest = projected[indices.get(id) ?? -1]
            if (!dest) return null
            const a = projected[preview]
            const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 }
            const end = {
              x: dest.x + dest.width / 2,
              y: dest.y + dest.height / 2,
            }
            return (
              <div
                key={id}
                aria-hidden="true"
                className={
                  "pointer-events-none absolute top-0 left-0 origin-left border-t border-dashed border-primary/60 " +
                  motion
                }
                style={{
                  opacity: strength,
                  width: distance(start, end),
                  transform:
                    "translate(" +
                    start.x +
                    "px," +
                    start.y +
                    "px) rotate(" +
                    Math.atan2(end.y - start.y, end.x - start.x) +
                    "rad)",
                }}
              />
            )
          })}
        {width > 0 &&
          height > 0 &&
          ordered.map((item, i) => {
            const full = active === item
            const box = full ? { x: 0, y: 0, width, height } : projected[i]
            const selected = i === preview && strength > 0.4

            return (
              <div
                key={item.id}
                inert={!!active && !full}
                className={
                  "absolute top-0 left-0 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm " +
                  motion +
                  (selected || full
                    ? " border-primary shadow-[0_0_38px_-10px] shadow-primary/25"
                    : " border-border")
                }
                style={{
                  width: box.width,
                  height: box.height,
                  transform: "translate(" + box.x + "px," + box.y + "px)",
                  zIndex: full ? 3 : selected ? 2 : 1,
                  opacity: active && !full ? 0 : 1,
                }}
              >
                <button
                  type="button"
                  aria-label={item.title}
                  data-card={item.id}
                  ref={(node) => {
                    if (node) buttons.current.set(item.id, node)
                    else buttons.current.delete(item.id)
                  }}
                  className={
                    "h-full w-full cursor-pointer flex-col justify-center gap-3 overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring " +
                    (full ? "hidden" : "flex") +
                    (box.width >= 185 ? " px-4" : " px-2")
                  }
                  onFocus={(e) => {
                    if (
                      e.currentTarget.matches(":focus-visible") &&
                      !origin.current
                    )
                      reveal(i)
                  }}
                  onClick={(e) => {
                    if (!e.detail || !moved.current) show(item.id)
                  }}
                >
                  <CardPreview
                    item={item}
                    box={box}
                    selected={selected}
                    maxima={maxima}
                  />
                </button>
                {full && (
                  <CardDetail
                    item={item}
                    back={back}
                    maxima={maxima}
                    close={() => setOpenId(undefined)}
                    show={show}
                    related={item.related?.flatMap((id) =>
                      indices.has(id) ? [ordered[indices.get(id)!]] : []
                    )}
                  />
                )}
              </div>
            )
          })}
      </div>
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 pb-4 @3xl:px-7 @3xl:pb-6"
        hidden={!!active}
      >
        <span
          id={hint}
          className={
            "text-xs text-muted-foreground " +
            (ranked && sortKeys.length ? "sr-only @3xl:not-sr-only" : "")
          }
        >
          <span className="hidden @2xl:inline">
            Drag to pan　·　Scroll to zoom　·　
          </span>
          Select for details
        </span>
        {ranked && !!sortKeys.length && (
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              reset()
            }}
            className="max-w-40 rounded-md border border-border bg-card p-2 text-sm"
          >
            <option value="">Original order</option>
            {sortKeys.map((key) => (
              <option key={key} value={key}>
                {key} ↓
              </option>
            ))}
          </select>
        )}
        <div role="group" aria-label="Zoom" className={group}>
          <button
            type="button"
            className={control}
            disabled={camera.zoom <= 0.65}
            aria-label="Zoom out"
            onClick={() => zoomBy(0.8)}
          >
            <Icon name="minus" />
          </button>
          <span className="w-12 text-center font-mono text-xs text-foreground">
            {Math.round(camera.zoom * 100)}%
          </span>
          <button
            type="button"
            className={control}
            aria-label="Zoom in"
            disabled={camera.zoom >= 3}
            onClick={() => zoomBy(1.25)}
          >
            <Icon name="plus" />
          </button>
          <span className="h-5 border-l border-border" />
          <button
            type="button"
            className={control}
            aria-label="Reset view"
            title="Reset view"
            onClick={() => reset(true)}
          >
            <Icon name="fit" />
          </button>
        </div>
      </div>
    </section>
  )
}

type CardContent = { item: CanvasItem; maxima: Map<string, number> }

function CardPreview({
  item,
  box,
  selected,
  maxima,
}: CardContent & { box: Frame; selected: boolean }) {
  const medium = box.width >= 215 && box.height >= 144
  const large = box.width >= 285 && box.height >= 218
  return (
    <>
      <span className="flex w-full shrink-0 items-center gap-3">
        {item.artwork && box.width >= 130 && (
          <span
            aria-hidden="true"
            className="pointer-events-none block aspect-square shrink-0"
            style={{ width: Math.min(64, box.width * 0.26, box.height * 0.68) }}
          >
            {item.artwork}
          </span>
        )}
        <span className="min-w-0 flex-1">
          {item.category && box.height >= 52 && (
            <span className="block truncate font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
              {item.category}
            </span>
          )}
          <span
            className={
              "block truncate font-semibold tracking-tight " +
              (medium ? "text-xl" : "text-base")
            }
          >
            {item.title}
          </span>
        </span>
        {box.width >= 185 && (
          <span className={selected ? "text-primary" : "text-muted-foreground"}>
            <Icon name="open" />
          </span>
        )}
      </span>
      {medium && item.summary && (
        <span className="line-clamp-2 shrink-0 text-sm leading-5 text-muted-foreground">
          {item.summary}
        </span>
      )}
      {large && item.metrics && (
        <span className="w-full border-t border-border pt-3">
          <Metrics
            item={item}
            limit={box.height >= 240 ? 3 : 2}
            maxima={maxima}
          />
        </span>
      )}
    </>
  )
}

function CardDetail({
  item,
  back,
  maxima,
  close,
  show,
  related,
}: CardContent & {
  back: React.Ref<HTMLButtonElement>
  close: () => void
  show: (id: string) => void
  related?: CanvasItem[]
}) {
  const titleId = React.useId()
  return (
    <div
      data-detail=""
      className="h-full overflow-y-auto overscroll-contain p-4 @3xl:p-8"
    >
      <button
        type="button"
        ref={back}
        aria-describedby={titleId}
        className={control + " px-2"}
        onClick={close}
      >
        <Icon name="back" />
        Back to overview
      </button>
      <div className="mx-auto flex max-w-3xl flex-col gap-6 py-6 @3xl:flex-row @3xl:gap-12 @3xl:py-12">
        {item.artwork && (
          <div
            aria-hidden="true"
            className="mx-auto aspect-square w-28 shrink-0 self-center @3xl:w-56"
          >
            {item.artwork}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-5 wrap-anywhere">
          <div aria-live="polite">
            <p className="font-mono text-xs tracking-widest text-primary uppercase">
              {item.category}
            </p>
            <h2
              id={titleId}
              className="mt-2 text-4xl font-semibold tracking-tight"
            >
              {item.title}
            </h2>
          </div>
          <p className="leading-relaxed text-muted-foreground">
            {item.summary}
          </p>
          <Metrics item={item} maxima={maxima} />
          {item.detail}
          {related && !!related.length && (
            <div className="space-y-3 border-t border-border pt-5">
              <h3 className="font-medium">Related</h3>
              <div className="flex flex-wrap gap-2">
                {related.map((other) => (
                  <button
                    type="button"
                    key={other.id}
                    onClick={() => show(other.id)}
                    className={control + " border border-border px-3"}
                  >
                    {other.title}
                    <Icon name="open" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
