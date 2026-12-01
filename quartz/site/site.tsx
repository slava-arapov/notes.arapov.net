import { execFileSync } from "node:child_process"
import { cp, mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import type { QuartzComponent } from "../quartz/components/types"
import type { QuartzEmitterPluginInstance } from "../quartz/plugins/types"
import type { FilePath } from "../quartz/util/path"
import legacyUrls from "./legacy-urls.json"

const root = process.env.GARDEN_ROOT!
const domain = "https://notes.arapov.net"
const repository = "https://github.com/slava-arapov/notes.arapov.net"
const history = new Map<string, { date?: string; authors: string[] }>()
const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeZone: "Europe/Moscow" })
const migrationCommit = execFileSync("git", [
  "log", "--diff-filter=A", "-1", "--format=%H", "--", "quartz/site/legacy-urls.json",
], { cwd: root, encoding: "utf8" }).trim()
const contentMoveCommit = execFileSync("git", [
  "log", "--no-renames", "--diff-filter=A", "-1", "--format=%H", "--", "content/index.md",
], { cwd: root, encoding: "utf8" }).trim()

export const PageHistory: QuartzComponent = ({ fileData }) => {
  if (!fileData.relativePath) return null
  const path = `content/${fileData.relativePath}`
  let details = history.get(path)
  if (!details) {
    const entries = execFileSync("git", [
      "log", "--format=%H%x09%at%x09%aN", "--", path, `docs/${fileData.relativePath}`,
    ], { cwd: root, encoding: "utf8" }).trim().split("\n").filter(Boolean).map((line) => line.trimEnd().split("\t"))
      .filter(([commit]) => commit !== contentMoveCommit)
    const authors = [...new Set(entries.map(([, , author]) => author).filter(Boolean))]
    const updatedAt = entries.find(([commit]) => commit !== migrationCommit)?.[1]
    details = { date: updatedAt && new Date(Number(updatedAt) * 1000).toISOString(), authors }
    history.set(path, details)
  }
  const editPath = path.split("/").map(encodeURIComponent).join("/")
  return <footer class="garden-history">
    <p><a href={`${repository}/edit/main/${editPath}`}>Редактировать на GitHub</a></p>
    {details.date && <p>Обновлено <time dateTime={details.date}>{dateFormat.format(new Date(details.date))}</time></p>}
    {details.authors.length > 0 && <p>Текст писали {details.authors.join(", ")}</p>}
  </footer>
}

function pageUrl(slug: string) {
  if (slug === "index") return "/"
  if (slug.endsWith("/index")) return `/${slug.slice(0, -"index".length)}`
  return `/${encodeURI(slug)}`
}

export const AnalyticsFallback: QuartzComponent = () => (
  <noscript><img src="https://mc.yandex.ru/watch/90807140" hidden alt="" /></noscript>
)

const pinnedTabColor = { color: "#3eaf7c" }

export const GardenPages: QuartzEmitterPluginInstance = {
  name: "GardenPages",
  getQuartzComponents: () => [NavigationResources],
  externalResources: () => ({
    additionalHead: [
      <link rel="icon" href="/favicon.ico" />,
      <link rel="manifest" href="/manifest.webmanifest" />,
      <link rel="apple-touch-icon" href="/images/icons/apple-touch-icon.png" />,
      <link rel="mask-icon" href="/images/icons/safari-pinned-tab.svg" {...pinnedTabColor} />,
      <meta name="apple-mobile-web-app-status-bar-style" content="black" />,
      <meta name="apple-mobile-web-app-title" content="Заметки Арапова" />,
      <meta name="application-name" content="Заметки Арапова" />,
      <meta name="msapplication-TileColor" content="#3eaf7c" />,
      <meta name="theme-color" content="#28574e" />,
      (data) => <>{data.slug === "index" && <meta name="yandex-verification" content="ceba201486ccc015" />}</>,
      (data) => <>{data.slug && data.slug !== "404" && <link rel="canonical" href={domain + pageUrl(data.slug)} />}</>,
    ],
  }),
  async emit({ argv }) {
    await cp(join(root, "quartz", "public"), argv.output, { recursive: true })
    return Promise.all(legacyUrls.map(async (path) => {
      const target = pageUrl(path.slice(0, -".html".length))
      const output = join(argv.output, "ru", path)
      await mkdir(dirname(output), { recursive: true })
      await writeFile(output, `<!doctype html>
<html lang="ru-RU">
<head>
  <meta charset="utf-8">
  <link rel="canonical" href="${domain}${target}" />
  <title>Страница переехала</title>
</head>
<body>
  <a id="destination" href="${target}">Перейти к заметке</a>
  <script>location.replace(document.getElementById('destination').href + location.search + location.hash)</script>
</body>
</html>
`)
      return output as FilePath
    }))
  },
}

const NavigationResources: QuartzComponent = () => null
NavigationResources.beforeDOMLoaded = `
  document.addEventListener("click", (event) => {
    const link = event.target instanceof Element && event.target.closest("a[href]");
    if (link && link.origin === location.origin && /^\\/ru\\//.test(link.pathname)) {
      link.dataset.routerIgnore = "";
    }
  }, true);
  if (location.hostname === "notes.arapov.net") {
    window.ym = window.ym || function () { (window.ym.a ||= []).push(arguments) };
    window.ym.l = Date.now();
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://mc.yandex.ru/metrika/tag.js";
    document.head.append(tag);
    ym(90807140,"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,defer:true});
    document.addEventListener("nav", () => ym(90807140, "hit", location.href));
  }
`
