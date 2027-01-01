# Release verification

The website is a static Next.js export for GitHub Pages at https://tianjian.ai. Website source and public assets live in `site/`. The deployment artifact is `site/out`.

## Release checks

- `pnpm lint`: source lint.
- `pnpm test`: ATLAS data and figures, photography publishing and globe geometry.
- `pnpm build`: prerendered pages and static assets, then the pages of Footprint.
- `pnpm typecheck`: TypeScript validation.
- `pnpm check:export`: local HTML links, resource paths, custom domain and static-hosting files.
- `pnpm test:e2e`: desktop/mobile layouts, themes, accessibility and interactions against the static preview.

ATLAS and Footprint are reached from Home. The sitemap includes both, with the albums and photographs of Footprint. Its pages are written by `scripts/build-footprint.mjs` after the Next.js export.

## Publishing

The Pages workflow validates pull requests and publishes pushes to main. Repository Settings → Pages must use GitHub Actions, with tianjian.ai retained as the custom domain. After deployment, verify `/`, `/atlas/`, `/photography/`, the CV download and the separate `/NetForge/` documentation, and that `/research/`, `/publications/` and `/software/` lead to Home. No local build publishes the website.
