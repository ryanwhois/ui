import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import test from "node:test"
import { fileURLToPath } from "node:url"

const cwd = new URL(".", import.meta.url)
const script = fileURLToPath(new URL("catalog.mjs", cwd))
const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" })

test("catalogue reports metadata and install URLs at the requested revision", () => {
  const revision = git("rev-parse", "HEAD").trim()
  const prefix = "registry/ryanwhois"
  const read = (file) => JSON.parse(git("show", `${revision}:${prefix}/${file}`))
  const catalog = JSON.parse(
    execFileSync(process.execPath, [script, revision], { encoding: "utf8" })
  )

  const base = `https://raw.githubusercontent.com/ryanwhois/ui/${revision}/${prefix}/r`
  assert.equal(catalog.revision, revision)
  assert.equal(catalog.namespace, "@ryanwhois")
  assert.equal(catalog.namespaceUrl, `${base}/{name}.json`)
  assert.equal(catalog.schemaVersion, 1)

  const { entries } = read("versions.json")
  const { items } = read("registry.json")
  assert.deepEqual(
    catalog.items.map(({ name }) => name),
    items.map(({ name }) => name)
  )
  for (const { name, version, file, sha256, type, url } of catalog.items) {
    assert.deepEqual({ version, file, sha256 }, entries[name])
    assert.equal(type, read(`r/${name}.json`).type)
    assert.equal(url, `${base}/${name}.json`)
  }
})

test("catalogue rejects mutable refs", () => {
  const result = spawnSync(process.execPath, [script, "main"], {
    encoding: "utf8",
  })
  assert.equal(result.status, 2)
  assert.equal(result.stdout, "")
  assert.match(result.stderr, /<full-commit-sha>/)
})
