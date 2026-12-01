import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const cache = join(root, ".cache")
const version = "5.2.2"
const commit = "2386362d5716503007c1fec1ea362204ee711f13"
const args = process.argv.slice(2)
const preview = args.includes("--serve")
const engine = join(cache, `quartz-${version}${preview ? "-preview" : ""}`)
const npm = process.env.npm_execpath

function verifyEngine(directory) {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: directory, encoding: "utf8" }).trim()
  if (head !== commit) throw new Error(`Expected Quartz ${commit}, found ${head}`)
}

if (!existsSync(engine)) {
  mkdirSync(cache, { recursive: true })
  const staging = mkdtempSync(join(cache, "quartz-install-"))
  try {
    execFileSync("git", [
      "clone", "--depth", "1", "--branch", `v${version}`,
      "https://github.com/jackyzha0/quartz.git", staging,
    ], { stdio: "inherit" })
    verifyEngine(staging)
    renameSync(staging, engine)
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

verifyEngine(engine)
if (!existsSync(join(engine, "node_modules", ".package-lock.json"))) {
  execFileSync(process.execPath, [npm, "ci", "--no-audit", "--no-fund"], { cwd: engine, stdio: "inherit" })
}

const site = dirname(fileURLToPath(import.meta.url))
cpSync(join(site, "site"), join(engine, "garden"), { recursive: true })
cpSync(join(site, "site", "entry.ts"), join(engine, "quartz.ts"))
cpSync(join(site, "quartz.config.yaml"), join(engine, "quartz.config.yaml"))

const output = join(root, "dist", preview ? "preview" : "site")
execFileSync(process.execPath, [
  join(engine, "quartz", "bootstrap-cli.mjs"), "build",
  "--directory", join(root, "content"), "--output", output, ...args,
], { cwd: engine, env: { ...process.env, GARDEN_ROOT: root }, stdio: "inherit" })
