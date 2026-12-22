import { execFileSync } from "node:child_process"

const [revision, ...extraArgs] = process.argv.slice(2)
if (!/^[a-f0-9]{40}$/.test(revision ?? "") || extraArgs.length > 0) {
  console.error("Usage: node registry/ryanwhois/catalog.mjs <full-commit-sha>")
  process.exit(2)
}

const path = "registry/ryanwhois"
const read = (file) =>
  JSON.parse(
    execFileSync("git", ["show", `${revision}:${path}/${file}`], {
      cwd: new URL(".", import.meta.url),
      encoding: "utf8",
    })
  )

const registry = read("registry.json")
const versions = read("versions.json")
const baseUrl = `https://raw.githubusercontent.com/ryanwhois/ui/${revision}/${path}/r`

console.log(
  JSON.stringify(
    {
      schemaVersion: 1,
      revision,
      namespace: `@${registry.name}`,
      namespaceUrl: `${baseUrl}/{name}.json`,
      items: registry.items.map(({ name, title, description, type }) => {
        const { version, file, sha256 } = versions.entries[name]
        return {
          name,
          title,
          description,
          type,
          version,
          file,
          sha256,
          url: `${baseUrl}/${name}.json`,
        }
      }),
    },
    null,
    2
  )
)
