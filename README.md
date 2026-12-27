# px8.org

[Browse the px8.org project index](https://px8.org/). These personal AI-generated projects are unofficial. Verify information against original sources.

The homepage is a static, newest-first project index. The masthead pairs a custom wordmark with a locally stored, avatar-inspired night scene. Original cyan and orange SVG illustrations identify each project. System fonts and two dark palettes keep the index readable across screen sizes and color preferences. It requires no client-side JavaScript.

Read [AGENTS.md](AGENTS.md) for the publication workflow and the [px8-editorial skill](.agents/skills/px8-editorial/SKILL.md) for the default design. Each eligible publication gets one reviewed entry. GitHub Pages serves the committed root of `main`.

```sh
mise trust
mise install
mise exec -- npm ci
mise exec -- npm run discover
mise exec -- npm run images
mise exec -- npm run build
mise exec -- npm run check -- --discovery
mise exec -- npm run check -- --live
mise exec -- npm test
mise exec -- npm run preview
```

Preview at http://127.0.0.1:4173. Discovery writes an ignored report for manual review. Authored records live in `data/catalog.json`. New publications require a reviewed screenshot in `sources/screenshots/` for provenance. Those records are public in this repository and excluded from the homepage. The image build copies the original drawings from `sources/illustrations/` to content-addressed URLs. Release records live in `maintenance/`.

## Site information and discovery

The build uses a shared page shell in `templates/page.html`. Edit the project list, About, Contact and Privacy content in their named templates. Titles, public routes and the private reporting URL live in `scripts/site.mjs`. Run `mise exec -- npm run build` to refresh all four pages, robots.txt, sitemap.xml and .well-known/security.txt. Verify generated files with `mise exec -- node scripts/build.mjs --check` and run the normal checks and tests.

The sitemap includes the public index, information pages and catalog roots automatically. When a project changes, review its published reading pages and update the relative paths in `data/reading-pages.json`. Omit redirects, query strings, search results, downloadable files, build artifacts and private material. Check the listed URLs on the live site.

Keep public feedback separate from private vulnerability reports. Confirm both channels and maintainer notifications before renewing the fixed security.txt expiration in `scripts/build.mjs`. Set the date less than a year ahead and check the deployed HTTPS text file after publication. Revisit the privacy text when hosting, storage or third-party services change.
