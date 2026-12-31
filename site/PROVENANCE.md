# Sources and licences

## Application

ATLAS is built from [Magic UI Portfolio](https://github.com/magicuidesign/portfolio) at `5ef12e4c8bd0de3e22e89c2181ee77a35925ec8b`. Its MIT licence is retained in `LICENSE`. The application retains the Next.js App Router scaffold, the theme provider and utilities. The composition and content belong to this site.

Globe, Animated Beam, Aurora Text and Animated Theme Toggler originate in [Magic UI](https://github.com/magicuidesign/magicui) at `d7207e5692d14c00dceafa8488d6d01f197fa0e4`. Its MIT notice is retained in `LICENSE-MAGICUI.md`.

Progressive Blur comes from the [Magic UI registry](https://magicui.design/r/progressive-blur.json), with registry SHA256 `419301fc871365f0f113a8b58cca6b22ea956d8c385b1808a23c57050f581696`. Trends uses its masked backdrop layers with a 10px maximum, shared fade height and the site’s background tint. Its MIT notice is retained in `LICENSE-MAGICUI.md`.

Local component integrations add controlled motion, responsive rendering, resource cleanup and the site palette. Globe uses COBE 2.0.1. Leaving the viewport destroys the renderer. Beam paths retain their static geometry when moving gradients unmount.

The flat maps of ATLAS use `svg-dotted-map` 2.1.0. The dependency has been renamed upstream; ATLAS uses this pinned API. No Pro templates or paid components are included.

Home and the interactive explorations use [Funnel Display and Funnel Sans](https://github.com/Dicotype/Funnel), reduced to the characters that they need. The page for an unknown address uses the same files. Their SIL Open Font License is in `public/home/fonts/OFL.txt`. The hybrid network simulator draws the 40 COROP regions of 2024 published by [Statistics Netherlands](https://www.cbs.nl/en-gb/our-services/methods/definitions/corop-region), with simplified borders. The pictures of HerdLink, ATLAS and SSS-app on Home are screenshots of those applications.

Geist is served locally through the `geist` package. Its SIL Open Font License is included in the package.

## Content and assets

Professional content derives from the owner-approved CV at `public/Tianjian-Qin-CV.pdf`. CV source files and private working documents stay local. The portrait on Home is supplied by the site owner.

The photographs of Footprint are the site owner’s, prepared and hosted as described in [PHOTOGRAPHY.md](PHOTOGRAPHY.md). The coastlines of its map come from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain, simplified and drawn as directions and logarithmic distances from Wageningen.

Bibliographic checks of the publications are in [the citation audit](evidence/citation-audit/REPORT.md).

## Globe

The globe uses the shared Magic UI Animated Beam component with projected spherical paths. Movement links are solid green routes with glowing beams on five-second cycles. Blue nodes combine bright cores, breathing halos, expanding pulses and rotating segmented rings. Each ring follows the globe surface and foreshortens with its orientation. Animation runs while visible, stops for reduced motion and hidden documents, and releases both renderers on unmount.

While the reports load, nine decorative points and connections suggest a global network without claiming travel or specific collaborations.

`patches/cobe@2.0.1.patch` retains COBE's rendering and shaders. It writes the anchor stylesheet only when its contents change and restores the canvas to its parent when destroying the renderer. The lockfile applies this patch during installation.

## Background and icons

The background uses a sparse graph over a dot field, with slow node pulses that respect reduced motion.

`public/home/favicon.svg` is the icon of Home and Footprint. ATLAS uses its own logo, `public/atlas-logo.svg`, from [EvoLandEco/ATLAS](https://github.com/EvoLandEco/ATLAS); its MIT notice is in the file. The emblems in `public/logos/atlas/` identify the organizations whose reports ATLAS cites. They remain the property of those organizations.
