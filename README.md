# notes.arapov.net

This is the source for my personal notes website, [notes.arapov.net](https://notes.arapov.net/). Quartz 5 builds the site for GitHub Pages.

[ADR 0001 explains the choice of Quartz](docs/designs/adr/0001-use-quartz.md).

## Local set up

Use Git, Node.js 24 LTS, and npm 10.9.2 or later.

1. Clone the repository and run `npm ci`.
2. Run `npm run docs:dev` and open http://localhost:8080. Quartz watches changes to notes under `content/`.
3. Run `npm run docs:build` for a production build in `dist/site/`, then run `npm run docs:verify` to check the published paths and internal links.

The first run in each mode downloads the pinned Quartz release into `.cache/` and installs its dependencies from the upstream npm lockfile. Development previews use `dist/preview/`. Project settings live in `quartz/quartz.config.yaml` and `quartz/site/`. Restart the development server after editing those settings.

## Site URLs

The Russian site is served from `/`. Note canonical URLs omit `.html`. Existing `.html` and directory URLs still work, and the previous `/ru/` URLs redirect with their query strings and fragments on GitHub Pages. Quartz generates heading IDs. Notes live in `content/`, static files in `quartz/public/`, and the English archive in `archive/english/`.

The published VuePress routes are recorded in `quartz/site/legacy-urls.json`. For URL compatibility checks, use `npm run docs:verify` or serve the production artifact. The Quartz development server can strip query strings when it redirects `.html` URLs.

Page dates come from Git author timestamps. Keep the Markdown callout conversions and `quartz/site/legacy-urls.json` in the same migration commit so that Quartz can preserve the pre-migration dates. Later note edits update the dates normally.

## GitHub Pages

The `docs` workflow builds and checks the site on pull requests to `main`. Production deploys use the latest `main` revision.

1. Record the current Pages source, deployed revision, custom domain, and HTTPS setting. Confirm that the VuePress build on `gh-pages` is still available for rollback.
2. Build and verify the Quartz artifact. After reviewing it, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source** and run the `docs` workflow on `main`.
3. On the live HTTPS site, check `/`, `/work/`, and `/ru/writing/digital-garden.html?ref=old#ссылки`. The legacy URL should open the «Ссылки» heading and retain `ref=old`. Check a Russian search, such as «резюме», and confirm that an unknown path returns 404.
4. To roll back, restore the previous Pages source and check the same URLs against the preserved VuePress build.

## License

Source code is available under the [MIT license](LICENSE). Content is available under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license.
