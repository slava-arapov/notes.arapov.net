import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const output = join(root, "dist", "site")
const domain = "https://notes.arapov.net"
const legacy = JSON.parse(readFileSync(join(root, "quartz/site/legacy-urls.json"), "utf8"))
const content = JSON.parse(readFileSync(join(output, "static/contentIndex.json"), "utf8"))
const sitemap = readFileSync(join(output, "sitemap.xml"), "utf8")
const html = new Map()

function pagePath(path) {
  return path === "index.html" ? "/" : `/${path.replace(/\/index\.html$/, "/")}`
}

function attribute(value) {
  return value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'")
}

function page(path) {
  if (!html.has(path)) {
    const source = readFileSync(join(output, path), "utf8")
    const ids = new Set(Array.from(source.matchAll(/\sid="([^"]+)"/g), ([, id]) => attribute(id)))
    html.set(path, { source, ids })
  }
  return html.get(path)
}

for (const path of legacy) {
  const { source } = page(path)
  const canonical = domain + pagePath(path).replace(/\.html$/, "")
  assert.match(source, /name="generator" content="Quartz"/, path)
  assert(source.includes(`rel="canonical" href="${canonical}"`), `Wrong canonical URL in ${path}`)
  assert(sitemap.includes(`<loc>${canonical}</loc>`), `Missing canonical URL for ${path} in the sitemap`)
  assert.match(source, /href="https:\/\/github\.com\/slava-arapov\/notes\.arapov\.net\/edit\/main\/content\/[^"]+">Редактировать на GitHub/, `Wrong edit link in ${path}`)

  const old = page(`ru/${path}`).source
  assert(old.includes(`rel="canonical" href="${canonical}"`), `Wrong canonical URL in ru/${path}`)
  const href = old.match(/id="destination" href="([^"]+)"/)?.[1]
  assert.equal(domain + href, canonical, `Wrong fallback link in ru/${path}`)
  const script = old.match(/<script>([^<]+)<\/script>/)?.[1]
  assert(script, `Missing redirect script in ru/${path}`)
  const hash = `#${encodeURIComponent("ссылки")}`
  let redirect
  runInNewContext(script, {
    document: { getElementById: () => ({ href: domain + href }) },
    location: { search: "?ref=old&lang=ru", hash, replace: (value) => { redirect = value } },
  })
  assert.equal(redirect, `${canonical}?ref=old&lang=ru${hash}`, `Broken redirect in ru/${path}`)
}

for (const [slug, note] of Object.entries(content)) {
  assert(!/^(archive|designs|ru|\.)\//.test(slug), `Non-public content indexed at ${slug}`)
  const path = `${slug}.html`
  const { source } = page(path)
  assert.equal(typeof note.title, "string", `Missing title in the search index for ${path}`)
  for (const [, rawUrl] of source.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    const url = new URL(attribute(rawUrl), domain + pagePath(path))
    if (url.origin !== domain) continue
    const target = decodeURIComponent(url.pathname).slice(1)
    const candidates = target === "" || target.endsWith("/")
      ? [`${target}index.html`]
      : [target, `${target}.html`, `${target}/index.html`]
    const valid = candidates.some((candidate) => {
      if (!statSync(join(output, candidate), { throwIfNoEntry: false })?.isFile()) return false
      return !url.hash || !candidate.endsWith(".html") ||
        page(candidate).ids.has(decodeURIComponent(url.hash.slice(1)))
    })
    assert(valid, `Broken internal link in ${path} to ${rawUrl}`)
  }
}

assert.equal(legacy.filter((path) => content[path.slice(0, -5)]).length, legacy.length)
for (const entry of readdirSync(join(root, "quartz/public"), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name).slice(join(root, "quartz/public").length + 1)
  assert.deepEqual(readFileSync(join(output, path)), readFileSync(join(root, "quartz/public", path)), path)
}
assert(page("404.html").source.includes('body data-slug="404"'), "Missing Quartz 404 page")
for (const path of ["archive", "designs", ".vuepress", ".obsidian"]) {
  assert(!existsSync(join(output, path)), `Unexpected directory in publish artifact: ${path}`)
}
console.log(`Verified ${legacy.length} existing routes with their /ru/ variants, internal links, and public files.`)
