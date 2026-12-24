import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"

const read = path => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n")
const json = path => JSON.parse(read(path))
const { entries } = json("versions.json")
const { items } = json("registry.json")
assert.deepEqual(items, json("r/registry.json").items)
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
  assert.equal(entry.file, item.files[0].path)
  const { files } = json("r/" + item.name + ".json")
  assert.equal(files.length, item.files.length)
  const sources = item.files.map(({ path, type }, index) => {
    const source = read(path)
    assert.equal(files[index].path, path)
    assert.equal(files[index].type, type)
    assert.equal(files[index].content.replace(/\r\n/g, "\n"), source, path)
    return source
  })
  // A single source retains its original hash. Include every helper in multi-file items.
  assert.equal(createHash("sha256").update(sources.join("\0")).digest("hex"), entry.sha256)
  const before = previous[item.name]
  if (before && before.sha256 !== entry.sha256) {
    assert.ok(entry.version.localeCompare(before.version, "en", { numeric: true }) > 0, "Bump " + item.name)
  }
  console.log(item.name, entry.version, "verified")
}
