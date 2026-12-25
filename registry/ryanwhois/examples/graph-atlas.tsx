"use client"

import { useState } from "react"
import { ContinuousCanvas } from "../ui/continuous-canvas"
import { rail, software } from "./networks"
import { bodies } from "./solar-system"

const examples = {
  "World rail": rail,
  Software: software,
  "Solar system": bodies,
}

export function GraphAtlas() {
  const [name, setName] = useState<keyof typeof examples>("World rail")
  return (
    <ContinuousCanvas
      key={name}
      className="solar-system h-dvh"
      aria-label={name}
      defaultLayout="network"
      items={examples[name]}
      heading={
        <div className="flex items-center gap-2 @lg:gap-5">
          <h1 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              className="text-primary"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M5 11 19 5 27 19 13 27 5 11 27 19M19 5l-6 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="5" cy="11" r="4" />
              <circle cx="19" cy="5" r="4" />
              <circle cx="27" cy="19" r="4" />
              <circle cx="13" cy="27" r="4" />
            </svg>
            <span className="hidden @xs:inline">Graph Atlas</span>
          </h1>
          <div className="h-6 border-l border-border" />
          <label className="relative flex items-center">
            <select
              className="cursor-pointer appearance-none rounded-md border border-border bg-card py-2 pr-9 pl-3 text-sm font-medium"
              aria-label="Example"
              value={name}
              onChange={(e) => setName(e.target.value as keyof typeof examples)}
            >
              {Object.keys(examples).map((key) => (
                <option key={key}>{key}</option>
              ))}
            </select>
            <svg
              className="pointer-events-none absolute right-3"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="m1 4 5 5 5-5" />
            </svg>
          </label>
          {name !== "Solar system" && (
            <span className="hidden text-xs text-muted-foreground @5xl:inline">
              Simulated data
            </span>
          )}
        </div>
      }
    />
  )
}
