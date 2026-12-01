import type { QuartzComponent } from "../quartz/components/types"

type Item = [path: string, label?: string, children?: Item[]]

const sections: Item[] = [
  ["home/", "Дом и быт", [["home/konmari"]]],
  ["", "Заметки"],
  ["health/", "Здоровье"],
  ["management/", "Менеджмент"],
  ["writing/", "Письмо", [["writing/static-website-vuepress-github-pages"], ["writing/digital-garden"]]],
  ["work/", "Работа", [
    ["work/job-search"], ["work/cv"],
    ["work/interview/", "Собеседование", [
      ["work/interview/trivia"], ["work/interview/coding"],
      ["work/interview/system-design"], ["work/interview/behavioral"],
    ]],
    ["work/offer"], ["work/freelance"],
  ]],
  ["software-engineering/", "Разработка", [
    ["software-engineering/api", "API"],
    ["software-engineering/devops/", "DevOps", [["software-engineering/devops/docker"]]],
    ["software-engineering/front-end/", "Front end", [
      ["software-engineering/front-end/css"], ["software-engineering/front-end/html"],
    ]],
    ["software-engineering/git", "Git"],
    ["software-engineering/github", "GitHub"],
    ["software-engineering/javascript/", "JavaScript", [["software-engineering/javascript/vue"]]],
    ["software-engineering/php/", "PHP"],
    ["software-engineering/web/", "Web"],
    ["software-engineering/state-machines"],
    ["software-engineering/software-testing/", "Тестирование ПО", [
      ["software-engineering/software-testing/unit-javascript"],
      ["software-engineering/software-testing/unit-php"],
    ]],
  ]],
  ["fitness/", "Фитнес", [["fitness/exercises"], ["fitness/stretching"]]],
  ["productivity/", "Эффективность", [
    ["productivity/smartphone"],
    ["productivity/goals/", "Цели", [["productivity/goals/perfect-day"]]],
  ]],
  ["changelog", "Журнал изменений"],
]

export const Navigation: QuartzComponent = ({ allFiles, fileData }) => {
  const titles = new Map(allFiles.map(({ slug, frontmatter }) => [slug, frontmatter?.title]))
  const items = (entries: Item[]) => (
    <ul>
      {entries.map(([path, label, children]) => {
        const slug = !path || path.endsWith("/") ? `${path}index` : path
        const href = `/${path}`
        const link = <a href={href} aria-current={slug === fileData.slug ? "page" : undefined}>
          {label ?? titles.get(slug as typeof fileData.slug) ?? slug}
        </a>
        return <li key={path}>{children
          ? <details open={fileData.slug?.startsWith(path) || undefined}><summary>{link}</summary>{items(children)}</details>
          : link}</li>
      })}
    </ul>
  )
  return <nav class="garden-navigation" aria-label="Разделы сайта">
    <details class="mobile-only">
      <summary>Разделы</summary>
      {items(sections)}
    </details>
    <div class="desktop-only">{items(sections)}</div>
  </nav>
}

Navigation.css = `
  .garden-navigation ul { margin: 0; padding-left: 1rem; list-style: none; }
  .garden-navigation > .desktop-only > ul { padding-left: 0; }
  .garden-navigation li { margin: .3rem 0; }
  .garden-navigation [aria-current="page"] { text-decoration: underline; }
  .garden-navigation summary { cursor: pointer; }
`
