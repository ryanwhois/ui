import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

// Review both pins together before accepting another already published sync.
const forkRegistryTree = "f33b1d040a9ec2b6e7cff431707833af57e615fd"
const reviewedUpstream = "7d685c2bd1f478c9227ccf762c5724d98d15bbcd"
const upstreamRegistryTree = "5697b98b9fbe9f0cec56515d559fce793108205a"
const registryPath = "packages/registry"
const args = process.argv.slice(2)

function git(...args) {
  const result = spawnSync("git", args, { encoding: "utf8" })
  return result.status === 0 ? result.stdout.trim() : null
}

function isReviewedSync(base) {
  const mergeBase = git("merge-base", base, "HEAD")
  return (
    mergeBase !== null &&
    git("rev-parse", `${mergeBase}:${registryPath}`) === forkRegistryTree &&
    git("merge-base", "--is-ancestor", reviewedUpstream, "HEAD") !== null &&
    git("rev-parse", `${reviewedUpstream}:${registryPath}`) ===
      upstreamRegistryTree &&
    git("rev-parse", `HEAD:${registryPath}`) === upstreamRegistryTree
  )
}

if (
  process.env.GITHUB_REPOSITORY === "ryanwhois/ui" &&
  args.length === 1 &&
  isReviewedSync(args[0])
) {
  console.log(
    `Registry matches the reviewed upstream 0.3.1 tree at ${reviewedUpstream}.`
  )
  args[0] = reviewedUpstream
}

const checker = fileURLToPath(
  new URL("./check-registry-changeset.js", import.meta.url)
)
const result = spawnSync(process.execPath, [checker, ...args], {
  stdio: "inherit",
})
process.exitCode = result.status ?? 1
