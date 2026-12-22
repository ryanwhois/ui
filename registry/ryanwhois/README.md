# Ryanwhois Registry

This source registry holds small, project-neutral React components that use
shadcn’s semantic theme classes. It builds independently of the mirrored
upstream registry. The checked-in `r/` directory is the installable distribution.
Stage List was introduced against shadcn upstream merge base `2d3f1cd436b18ea12f24130de4df781355925b08`.

## Find And Adopt An Item

For applications using the shared design system, check the
[Interface System](https://github.com/ryanwhois/interface-system) catalogue and
installed package first. Prefer its packaged exports when the application
already uses them. Use this registry when a project needs its own editable copy
of a generic item.

Run the catalogue command from a checkout of this fork. Use a reviewed full
commit SHA that has already been pushed. The command reads the committed
metadata and versions at that revision, so local edits cannot affect the
result. It emits JSON with each item's title, purpose, registry type, version,
source path, hash and pinned install URL.

```powershell
node registry/ryanwhois/catalog.mjs <revision>
```

In the pinned source tree, `registry.json` lists the items and `versions.json`
contains versions and source hashes. These files are also readable directly
without running a script. `registry:ui` items in this collection use React and
semantic Tailwind 4 classes, with the consumer's shadcn setup. Check each
`registry:lib` item's requirements before copying it into another runtime.
For example, the Clock uses the browser DOM and can be consumed without React.

Record the item name, revision, version and hash alongside any local edits.
To upgrade, compare the two pinned catalogue entries and preview the new item
with `shadcn add --dry-run` and `shadcn add --diff`. Review the changes to the
copied files, merge consumer-specific edits and rerun the consumer's tests.
When the same change would help other applications, propose it upstream with
the usage conditions and a regression test. Keep domain behavior in the
consumer.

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
