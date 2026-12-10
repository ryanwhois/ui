"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface StageListItem {
  id: string
  label: React.ReactNode
  status: React.ReactNode
  dependencies?: readonly { id: string; label: React.ReactNode }[]
}

interface StageListProps
  extends Omit<React.ComponentProps<"ol">, "children" | "onSelect"> {
  items: readonly StageListItem[]
  selectedId?: string
  onSelect: (id: string) => void
}

export function StageList({
  items,
  selectedId,
  onSelect,
  className,
  "aria-label": label = "Stages",
  ...props
}: StageListProps) {
  return (
    <ol
      role="list"
      aria-label={label}
      className={cn("m-0 grid list-none gap-2 p-0", className)}
      {...props}
    >
      {items.map((item) => {
        const selected = item.id === selectedId

        return (
          <li
            key={item.id}
            className={cn(
              "rounded-md border border-border",
              selected && "border-primary/50 bg-accent text-accent-foreground"
            )}
          >
            <button
              type="button"
              aria-current={selected ? "step" : undefined}
              className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-md px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              onClick={() => onSelect(item.id)}
            >
              <span className="min-w-0 wrap-anywhere font-medium">
                {item.label}
              </span>
              <span className="min-w-0 wrap-anywhere text-xs text-muted-foreground">
                {item.status}
              </span>
            </button>
            {item.dependencies && item.dependencies.length > 0 && (
              <div className="px-3 pb-2 text-xs text-muted-foreground">
                <span className="font-medium" aria-hidden="true">
                  Depends On
                </span>
                <ul
                  role="list"
                  aria-label="Dependencies"
                  className="m-0 list-none p-0"
                >
                  {item.dependencies.map((dependency) => (
                    <li key={dependency.id} className="wrap-anywhere">
                      {dependency.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
