"use client"

import { ContinuousCanvas, type CanvasItem } from "../ui/continuous-canvas"
import { Planet } from "./planet"

// Rounded values for demonstrating comparisons across very different scales.
function body(
  title: string,
  category: string,
  summary: string,
  detail: string,
  radius: number,
  gravity: number,
  density: number,
  related: string[]
): CanvasItem {
  const id = title.toLowerCase()
  return {
    id,
    title,
    category,
    summary,
    detail: <p className="leading-relaxed">{detail}</p>,
    artwork: <Planet id={id} />,
    related,
    metrics: [
      { label: "Radius", value: radius, unit: "km" },
      { label: "Gravity", value: gravity, unit: "m/s²" },
      { label: "Density", value: density, unit: "g/cm³" },
    ],
  }
}

export const bodies = [
  body(
    "Earth",
    "Terrestrial",
    "Our ocean world, the only place known to support life.",
    "Liquid water covers around 71% of Earth’s surface. Its tilted axis gives us seasons as we travel around the Sun.",
    6371,
    9.81,
    5.51,
    ["mars", "venus", "sun", "jupiter"]
  ),
  body(
    "Mars",
    "Terrestrial",
    "Iron minerals in the dust give the red planet its rusty colour.",
    "Ancient river valleys trace a wetter past. Today, water ice lies beneath the surface and in the polar caps.",
    3390,
    3.71,
    3.93,
    ["earth", "jupiter"]
  ),
  body(
    "Saturn",
    "Gas giant",
    "Countless pieces of water ice orbit in broad, thin rings.",
    "Particles in the inner rings travel faster than those further out. Some moons shepherd these particles into narrow bands.",
    58232,
    10.44,
    0.69,
    ["jupiter", "uranus"]
  ),
  body(
    "Sun",
    "Star",
    "A sphere of hot plasma at the centre of our solar system.",
    "Hydrogen nuclei fuse into helium deep in the core. Once light leaves the Sun’s surface it takes about eight minutes to reach Earth.",
    695700,
    274,
    1.41,
    ["mercury", "venus", "earth"]
  ),
  body(
    "Neptune",
    "Ice giant",
    "The outermost planet has the fastest winds in the solar system.",
    "Neptune completes one orbit in roughly 165 Earth years. The large moon Triton orbits in the opposite direction to the planet’s rotation.",
    24622,
    11.15,
    1.64,
    ["uranus", "saturn"]
  ),
  body(
    "Mercury",
    "Terrestrial",
    "The smallest planet circles the Sun in just 88 Earth days.",
    "Its thin exosphere holds little heat. Temperatures swing dramatically between day and night, yet ice survives in permanently shadowed craters.",
    2440,
    3.7,
    5.43,
    ["sun", "venus"]
  ),
  body(
    "Jupiter",
    "Gas giant",
    "The largest planet hosts a storm wider than Earth.",
    "The Great Red Spot is a long-lived vortex. Bands of clouds trace powerful jets that blow in alternating directions across the planet.",
    69911,
    24.79,
    1.33,
    ["saturn", "mars", "earth"]
  ),
  body(
    "Uranus",
    "Ice giant",
    "An extreme tilt sends this planet rolling along its orbit.",
    "Each pole spends about 21 Earth years in continuous sunlight at a time. Methane in the atmosphere absorbs red light.",
    25362,
    8.69,
    1.27,
    ["saturn", "neptune"]
  ),
  body(
    "Venus",
    "Terrestrial",
    "A thick atmosphere traps heat on Earth’s closest twin in size.",
    "Clouds of sulphuric acid hide a volcanic surface. Venus rotates so slowly that a single turn takes longer than its journey around the Sun.",
    6052,
    8.87,
    5.24,
    ["mercury", "earth", "sun"]
  ),
]

export function SolarSystem() {
  return (
    <ContinuousCanvas
      aria-label="Solar system"
      className="solar-system h-dvh"
      items={bodies}
      defaultFocusId="earth"
      heading={
        <div className="flex items-center gap-2 @3xl:gap-3">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            className="hidden text-primary @xs:block"
            aria-hidden="true"
          >
            <circle cx="20" cy="20" r="11" fill="currentColor" />
            <ellipse
              cx="20"
              cy="20"
              rx="20"
              ry="6"
              transform="rotate(-35 20 20)"
              fill="none"
              stroke="var(--background)"
              strokeWidth="5"
            />
            <ellipse
              cx="20"
              cy="20"
              rx="20"
              ry="6"
              transform="rotate(-35 20 20)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="30" cy="6" r="2" fill="currentColor" />
          </svg>
          <div>
            <h1 className="text-lg @3xl:text-xl font-semibold tracking-tight">
              Orbital Atlas
            </h1>
            <p className="font-mono text-[10px] tracking-[.16em] text-muted-foreground uppercase">
              Solar system
            </p>
          </div>
        </div>
      }
    />
  )
}
