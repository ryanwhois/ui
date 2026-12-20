# Ryanwhois Registry

This source registry holds small, project-neutral React components that use
shadcn’s semantic theme classes. It builds independently of the mirrored
upstream registry. The checked-in `r/` directory is the installable distribution.
Stage List was introduced against shadcn upstream merge base `2d3f1cd436b18ea12f24130de4df781355925b08`.

## Stage List

Use Stage List alongside a workflow diagram or independently when the user
needs a compact inspection view. Supply ordered stages with readable status
text and optional dependency labels. Selection is controlled by the consumer.
Tab moves through the stage buttons. Enter and Space select the focused stage.
The current stage exposes `aria-current="step"` and dependencies remain readable
as a list. A selection does not execute workflow actions.

From a shadcn React and Tailwind 4 project, pin the registry to a reviewed fork
commit. Replace `<revision>` with the full commit SHA that contains this directory.

```powershell
pnpm dlx shadcn@4.24.1 registry add '@ryanwhois=https://raw.githubusercontent.com/ryanwhois/ui/<revision>/registry/ryanwhois/r/{name}.json'
pnpm dlx shadcn@4.24.1 view @ryanwhois/stage-list
pnpm dlx shadcn@4.24.1 add @ryanwhois/stage-list --dry-run
pnpm dlx shadcn@4.24.1 add @ryanwhois/stage-list
```

In an npm consumer, replace `pnpm dlx` with `npx`. The item uses only React,
the consumer’s `cn` helper and Tailwind’s semantic theme classes. It supports
Radix and Base UI shadcn projects and adds no dependency.

```tsx
"use client"

import * as React from "react"

import { StageList } from "@/components/ui/stage-list"

const items = [
  { id: "prepare", label: "Prepare", status: "Complete" },
  {
    id: "review",
    label: "Review",
    status: "Ready",
    dependencies: [{ id: "prepare", label: "Prepare" }],
  },
]

export function StagePicker() {
  const [selectedId, setSelectedId] = React.useState("prepare")

  return (
    <StageList
      aria-label="Workflow stages"
      items={items}
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  )
}
```

Use display text or noninteractive markup for `label` and `status`.
Give stage and dependency rows stable IDs. Handle empty inputs, stage
descriptions, graph data and the detail panel in the consumer.

## Preference Fields

Version 1.0.0 adds `@ryanwhois/preference-fields` to the same pinned registry.
It uses only React. Group related choices under a visible legend and give each
field a stable, unique ID. Each option has a string value and readable label.
The host supplies the selected values, updates them in `onChange(id, value)`
and owns any persistence. Native selects retain arrow-key navigation. Disable
a field or the entire group while a change is pending. Apply the host's
semantic CSS through the fieldset's `className`.

```tsx
<PreferenceFields
  legend="Display"
  fields={[{ id: "mode", label: "Mode", value: mode, options: [
    { value: "light", label: "Light" }, { value: "dark", label: "Dark" },
  ] }]}
  onChange={(_, value) => setMode(value)}
/>
```

The item targets the same upstream base as Stage List. The existing item and
the upstream registry are unchanged. Compare the shipped source and SHA-256
against `versions.json` before updating a consumer.

## Clock

The `@ryanwhois/clock` registry library attaches a locale-aware date and
24-hour clock to an existing HTML time element. It has no styling or React
dependency. Hosts choose their own locale and IANA time zone, or omit both to
use the browser defaults. The clock aligns updates to minute boundaries,
restarts when a page becomes visible and never creates a live region. Call
the returned cleanup function when removing the clock.

```ts
import { bindClock } from "@/lib/clock"

const stop = bindClock(timeElement, { locale: "en-GB", timeZone: "UTC" })
stop()
```

This is an additive library item on the same upstream base as Stage List.
Run `node --experimental-strip-types --test clock.test.mjs` with Node 22.13+
for midnight, visibility, invalid-zone and cleanup checks.

## Build And Verify

Run from this directory using the fork’s package runner.

```powershell
pnpm dlx shadcn@4.24.1 build registry.json --output r
node verify.mjs
```

For an update, increment the changed item’s semantic version and refresh its LF-normalized source hash. Run `node verify.mjs <previous-full-sha>` against a revision that includes the version register. The check rejects an unchanged version for modified source.

Review changes to the component and the generated artifacts together. In a
fresh shadcn consumer, verify import paths, the production build, keyboard
selection, retained focus, visible status without colour, dependency labels
and wrapping for long labels on a narrow viewport. Use a commit-pinned raw
URL to install the reviewed distribution. The upstream monorepo’s deploy and
release workflows are independent of this registry.

[shadcn static registries](https://ui.shadcn.com/docs/registry/getting-started),
[Registry item reference](https://ui.shadcn.com/docs/registry/registry-item-json)

## Mode Button

`@ryanwhois/mode-button` 1.0.0 is a React-only toolbar action for a
host-controlled binary mode. Keep the label stable, supply short localized
status strings if needed and style the control through className. Space or
Enter requests a change. The visible status and aria-pressed reflect the
host value while the host handles persistence. Use disabled while pending.

```tsx
<ModeButton label="Preview" enabled={preview} onChange={setPreview} />
```

This additive item targets the same upstream base as Stage List. No
upstream or existing registry item changes are required.
