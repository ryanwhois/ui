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

## Continuous Canvas

`@ryanwhois/continuous-canvas` 1.1.0 supports zoomable graphs and related
cards. It uses React 19, Tailwind 4 and the host's shadcn colour tokens.
The component and its four helpers install together. The example artwork and
data stay outside the distribution. This is an independent implementation
inspired by Chuanqi Sun's [Continuous UI](https://github.com/chuanqisun/continuous-ui).

With the pinned namespace above, run
`pnpm dlx shadcn@4.24.1 add @ryanwhois/continuous-canvas`.

```tsx
import { ContinuousCanvas } from "@/components/ui/continuous-canvas"

export function ReadingMap() {
  return (
    <ContinuousCanvas
      aria-label="Reading map"
      className="h-[40rem]"
      heading={<h2>Reading map</h2>}
      defaultFocusId="light"
      items={[
        {
          id: "light",
          title: "Light",
          summary: "Explore how light moves through a lens.",
          metrics: [{ label: "Reading time", value: 5, unit: "min" }],
          related: ["colour"],
          detail: <p>A glass lens bends light at both surfaces.</p>,
        },
        {
          id: "colour",
          title: "Colour",
          summary: "Explore how a prism separates wavelengths.",
          metrics: [{ label: "Reading time", value: 3, unit: "min" }],
          related: ["light"],
        },
      ]}
    />
  )
}
```

- Give the canvas a height. Use stable, unique string IDs. `related` lists
  other IDs. Unknown IDs are skipped. Supply square, decorative, noninteractive
  `artwork` and an optional `category`. Interactive content belongs in `detail`.
- Hover or Tab to preview a card. Scroll or pinch to zoom and drag to pan.
  Select a card with a click, tap, Enter or Space. Follow related items,
  then use Escape or Back to return to the original card. Reset view restores
  the starting zoom and requests the default preview when it fits.
- `defaultLayout` accepts `cluster` (default), `orbit`, `grid`, `list` or `network`.
  Grid and list support descending sort by metric. Use unique metric labels
  per item and consistent units for each label. Bars compare nonnegative
  values with the largest value for that label in the collection.
- Cards remain mounted across card layout changes. Reduced motion disables
  movement transitions. Choose `defaultLayout="network"` for large datasets.

### Explore a network

Pass the complete collection, with each item's `related` IDs referencing
other items. Give the component a new React key when switching datasets.
The graph indexes links in both directions and ignores duplicates, self-links
and missing IDs. Categories group nodes in the overview.

```tsx
<ContinuousCanvas
  key={dataset.id}
  className="h-dvh"
  defaultLayout="network"
  items={dataset.items}
  aria-label={dataset.name}
/>
```

1. Tap a dot to inspect its data. Zoom over it with the wheel or pinch, or use
   the zoom buttons for the selected node. At 300%, the target moves to the
   centre and zoom resets to 100%. The next zoom can follow any other node.
2. Each step builds a fresh graph from the full dataset. It includes up to 80
   nodes starting with direct neighbours, then second-degree connections,
   then a third hop for sparse groups. Branches take turns filling the limit.
   The inspector still lists every direct connection of the selected node.
3. Double-click a node, press **Centre on node**, or choose a direct connection
   to jump immediately. Search spans the full dataset. Arrow keys select a
   result and Enter opens it. On the focused graph, arrow keys step through
   the visible nodes and Enter centres the selection.
4. Back, Forward and Escape revisit graphs. **Reset view** fits the current
   graph. **Overview** returns to the complete network.
5. The graph uses a single Canvas 2D surface. Opening **Cards** from a network
   overview of more than 100 items shows the selected neighbourhood to limit
   DOM size. On a related card, zooming to 300% enters its graph. Clicking
   the card still opens its detail view.

### Try the examples

Copy [examples](examples) next to the installed `ui` folder, import
`examples/solar-system.css` after the theme, and render `<GraphAtlas />` from
[graph-atlas.tsx](examples/graph-atlas.tsx). All data and artwork are local.
Rail routes, software dependencies and their measurements are simulated.

| Example | Nodes | Distinct links |
| --- | ---: | ---: |
| World rail | 1,200 | 3,204 |
| Software | 4,096 | 33,796 |
| Solar system | 9 | 12 |

For the original card-first example, render `<SolarSystem />` from
[solar-system.tsx](examples/solar-system.tsx).

Run the geometry, dataset and navigation checks from this directory.

```sh
node --experimental-strip-types --test continuous-layout.test.mjs network-layout.test.mjs examples/networks.test.mjs
```

In a browser, zoom into Tokyo Central, then Paris Central. Confirm that each
becomes the centre of its own graph, then use Back to revisit Tokyo. Try the
same with two-finger pinch and reduced motion. In the Solar system card view,
sort by radius to put the Sun first. Open Earth, follow Mars and press Escape
to return focus to Earth.

## Build And Verify

Run from this directory using the fork’s package runner.

```powershell
pnpm dlx shadcn@4.24.1 build registry.json --output r
node verify.mjs
```

For an update, increment the changed item’s semantic version and refresh its LF-normalized source hash. For a multi-file item, join the sources in registry order with a single NUL byte between files before hashing. Run `node verify.mjs <previous-full-sha>` against a revision that includes the version register. The check rejects an unchanged version for modified source.

Review changes to the component and the generated artifacts together. In a
fresh shadcn consumer, verify import paths, the production build, keyboard
selection, retained focus, visible status without colour, dependency labels
and wrapping for long labels on a narrow viewport. Use a commit-pinned raw
URL to install the reviewed distribution. The upstream monorepo’s deploy and
release workflows are independent of this registry.

[shadcn static registries](https://ui.shadcn.com/docs/registry/getting-started),
[Registry item reference](https://ui.shadcn.com/docs/registry/registry-item-json)
