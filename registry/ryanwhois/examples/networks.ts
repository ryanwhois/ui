// Fictional routes, module dependencies and measurements. Build the examples
// locally so their IDs, ordering and values stay stable across graph changes.
const regions = {
  "East Asia":
    "Tokyo Osaka Kyoto Nagoya Sapporo Seoul Busan Beijing Shanghai Taipei",
  Europe:
    "Paris London Amsterdam Berlin Copenhagen Vienna Zürich Milan Madrid Lisbon",
  "North America":
    "Toronto Montréal Boston Chicago Denver Vancouver Seattle Portland Dallas Atlanta",
  "South America":
    "Lima Quito Bogotá Medellín Caracas Brasília Recife Curitiba Córdoba Santiago",
  Africa:
    "Nairobi Kampala Kigali Mombasa Luxor Cairo Alexandria Tunis Casablanca Dakar",
  "West Asia":
    "Istanbul Ankara Tbilisi Yerevan Baku Tehran Doha Dubai Muscat Amman",
  "South Asia":
    "Delhi Jaipur Mumbai Hyderabad Chennai Bengaluru Kolkata Dhaka Lahore Karachi",
  Oceania:
    "Sydney Melbourne Canberra Adelaide Perth Brisbane Newcastle Auckland Wellington Christchurch",
}

const stops = [
  "Central",
  "Market",
  "Museum",
  "Gardens",
  "University",
  "North Gate",
  "Airport",
  "Stadium",
  "Midtown",
  "Library",
  "South Gate",
  "Exchange",
  "Park",
  "Opera",
  "Old Town",
]

const domains = {
  Edge: "Gateway Proxy Router Ingress Egress Tunnel Firewall Resolver Filter Balancer Relay Mirror Origin Redirect Crawler Sitemap",
  Identity:
    "Account Session Login Tenant Profile Access Policy Consent Invite Role Token Device Directory Group Audit Recovery",
  Commerce:
    "Cart Order Stock Product Pricing Tax Currency Billing Invoice Returns Checkout Shipping Loyalty Payout Merchant Coupon",
  Storage:
    "Bucket Object Index Table Blob Cache Segment Volume Partition Replica Snapshot Journal Backup Migration Archive Schema",
  Messaging:
    "Inbox Queue Delivery Template Webhook Dispatch Event Topic Stream Push Digest Channel Subscription Email Feed Notification",
  Search:
    "Query Ranking Relevance Synonym Keyword Facet Suggestion Autocomplete Spelling Snippet Document Embedding Vector Similarity Language Intent",
  Analytics:
    "Report Dashboard Dataset Model Experiment Cohort Prediction Insight Forecast Attribution Funnel Audience Conversion Retention Revenue Trend",
  Platform:
    "Runtime Build Package Deploy Release Cluster Health Log Trace Metric Alert Worker Scheduler Container Config Status",
}

const components = [
  "Core",
  "API",
  "Client",
  "Adapter",
  "Handler",
  "Parser",
  "Validator",
  "Codec",
  "Reader",
  "Writer",
  "Store",
  "Buffer",
  "Pool",
  "Registry",
  "Mapper",
  "Factory",
  "Engine",
  "Planner",
  "Runner",
  "Dispatcher",
  "Listener",
  "Publisher",
  "Monitor",
  "Watcher",
  "Bridge",
  "Sync",
  "Loader",
  "Exporter",
  "Agent",
  "Console",
  "SDK",
  "CLI",
]

// Related IDs preserve insertion order. Put hub and express connections
// first, followed by local connections and less frequent interchanges.
function network(
  groups: Record<string, string>,
  parts: string[],
  prefix: "station" | "module"
) {
  const dense = prefix === "module"
  const steps = dense ? [1, 2, 3, 5, 8, 11] : [1, 3]
  const names = Object.keys(groups)
  const rows = Object.values(groups).map((group) => group.split(" "))
  const places = rows.flat()
  const size = parts.length
  const stride = rows[0].length * size
  if (rows.some((row) => row.length !== rows[0].length)) {
    throw new Error("Network groups must have the same number of hubs")
  }
  const nodes = places.flatMap((place, i) =>
    parts.map((part, j) => ({
      id: prefix + "-" + (i * size + j),
      title: place + " " + part,
      category: names[Math.floor((i * size) / stride)],
      links: new Set<number>(),
    }))
  )

  function link(a: number, b: number) {
    nodes[a].links.add(b)
    nodes[b].links.add(a)
  }
  for (let group = 0; group < nodes.length; group += stride) {
    // All regional hubs connect. Each local hub also connects to its region.
    for (let other = group + stride; other < nodes.length; other += stride)
      link(group, other)
    for (let offset = size; offset < stride; offset += size)
      link(group, group + offset)
    for (let offset = 0; offset < stride; offset += size) {
      const base = group + offset
      const next = group + ((offset + size) % stride)
      link(base, next)
      for (let j = 0; j < size; j++) {
        const node = base + j
        if (j && j % 4 === 0) link(base, node)
        // Local loops, then express shortcuts. Module graphs have denser
        // internal dependencies and share components with adjacent services.
        for (const step of steps) {
          link(node, base + ((j + step) % size))
        }
        if (j % 3 === 0 || dense) link(node, next + j)
        if (dense) link(node, next + ((j + 7) % size))
        if (j === 6 || j === 12) link(node, (node + stride) % nodes.length)
      }
    }
  }
  return nodes.map(({ links, ...node }) => ({
    ...node,
    related: Array.from(links, (index) => nodes[index].id),
    destinations: Array.from(links)
      .slice(0, 2)
      .map((index) => nodes[index].title),
  }))
}

export const rail = network(regions, stops, "station").map(
  ({ destinations, ...node }, i) => {
    const hub = i % stops.length === 0
    const platforms = hub ? 12 + (i % 13) : 2 + (i % 7)
    const frequency = hub
      ? 3 + (Math.floor(i / stops.length) % 3)
      : 6 + ((i * 7) % 11)
    const count = node.related.length
    return {
      ...node,
      summary: `${hub ? "Intercity hub" : "Local station"} with ${count} direct connections. Trains every ${frequency} minutes at peak times.`,
      detail: `The first departure from ${node.title} is at 05:${String((i * 17) % 60).padStart(2, "0")}. Change here for ${destinations[0]} or ${destinations[1]}.`,
      metrics: [
        { label: "Platforms", value: platforms },
        { label: "Riders/day", value: platforms * (1000 + ((i * 137) % 4000)) },
        { label: "Connections", value: count },
      ],
    }
  }
)

export const software = network(domains, components, "module").map(
  ({ destinations, ...node }, i) => {
    const service = node.title.split(" ")[0]
    const version = Math.floor(i / components.length)
    const count = node.related.length
    const calls =
      (i % components.length === 0 ? 12000 : 350) + ((i * 1193) % 8000)
    return {
      ...node,
      summary: `${node.category} module in the ${service} service. Exchanges data with ${count} other components.`,
      detail: `Package ${node.title.toLowerCase().replace(" ", "-")} runs on ${Math.ceil(calls / 900)} replicas. Version ${1 + (version % 6)}.${version % 20}.${version % 13} sends most requests to ${destinations[0]} and ${destinations[1]}.`,
      metrics: [
        { label: "Requests/s", value: calls },
        { label: "P95 latency", value: 4 + ((i * 37) % 140), unit: "ms" },
        { label: "Connections", value: count },
      ],
    }
  }
)
