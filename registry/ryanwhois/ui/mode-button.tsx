"use client"

import type { AriaAttributes } from "react"

export type ModeButtonProps = Pick<AriaAttributes, "aria-controls" | "aria-label"> & {
  label: string
  enabled: boolean
  onChange: (enabled: boolean) => void
  disabled?: boolean
  className?: string
  onLabel?: string
  offLabel?: string
}

/** Controlled toolbar action with a stable accessible name and visible status. */
export function ModeButton({
  label,
  enabled,
  onChange,
  onLabel = "On",
  offLabel = "Off",
  ...props
}: ModeButtonProps) {
  return (
    <button
      {...props}
      type="button"
      data-slot="mode-button"
      aria-pressed={enabled}
      onClick={() => onChange(!enabled)}
    >
      {label} <span aria-hidden="true">{enabled ? onLabel : offLabel}</span>
    </button>
  )
}
