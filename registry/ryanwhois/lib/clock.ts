export interface ClockOptions {
  locale?: string
  timeZone?: string
}

/** Render a locale-aware clock without repeatedly announcing time changes. */
export function bindClock(time: HTMLTimeElement, options: ClockOptions = {}) {
  const { locale, timeZone } = options
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  })
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  })
  const doc = time.ownerDocument
  const day = doc.createElement("span")
  const hour = doc.createElement("span")
  day.dataset.slot = "clock-date"
  hour.dataset.slot = "clock-time"
  time.replaceChildren(day, " ", hour)
  time.title = date.resolvedOptions().timeZone
  let timer: ReturnType<typeof setTimeout> | undefined
  function update() {
    clearTimeout(timer)
    const now = new Date()
    day.textContent = date.format(now)
    hour.textContent = clock.format(now)
    time.dateTime = now.toISOString()
    if (!doc.hidden) timer = setTimeout(update, 60000 - (now.getTime() % 60000))
  }
  update()
  doc.addEventListener("visibilitychange", update)
  return () => {
    clearTimeout(timer)
    doc.removeEventListener("visibilitychange", update)
  }
}
