import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"

const read = path => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n")
const json = path => JSON.parse(read(path))
const { schemaVersion, entries } = json("versions.json")
assert.equal(schemaVersion, 1)
const registry = json("registry.json")
const { items } = registry
assert.deepEqual(registry, json("r/registry.json"))
assert.deepEqual(Object.keys(entries).sort(), items.map(item => item.name).sort())
let previous = {}
if (process.argv[2]) {
  const ref = process.argv[2]
  assert.match(ref, /^[a-f0-9]{40}$/)
  previous = JSON.parse(execFileSync("git", ["show", ref + ":registry/ryanwhois/versions.json"], { encoding: "utf8" })).entries
}
for (const item of items) {
  const entry = entries[item.name]
  assert.match(entry.version, /^\d+\.\d+\.\d+$/)
  assert.equal(
    item.files.length,
    1,
    "Version records currently support one file per item"
  )
  assert.equal(entry.file, item.files[0].path)
  const source = read(entry.file)
  const { $schema, files, ...metadata } = json("r/" + item.name + ".json")
  assert.equal($schema, "https://ui.shadcn.com/schema/registry-item.json")
  assert.equal(files.length, 1)
  const [{ content, ...file }] = files
  assert.deepEqual({ ...metadata, files: [file] }, item)
  assert.equal(source, content.replace(/\r\n/g, "\n"))
  assert.equal(createHash("sha256").update(source).digest("hex"), entry.sha256)
  const before = previous[item.name]
  if (before && before.sha256 !== entry.sha256) {
    assert.ok(entry.version.localeCompare(before.version, "en", { numeric: true }) > 0, "Bump " + item.name)
  }
  console.log(item.name, entry.version, "verified")
}
