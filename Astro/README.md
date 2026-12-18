# Consultive: Business Consulting Astro Theme

A modern business consulting theme for agencies, consultants and startups, built with Astro 7.
Blog posts and case studies come from a Strapi CMS (see [`../Strapi`](../Strapi/README.md)), or from
the bundled content snapshot when no CMS is connected.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home |
| `/about-us` | About |
| `/service` | Services |
| `/pricing` | Pricing (monthly / yearly tabs, plan comparison) |
| `/blog` | Blog (all posts) |
| `/blog-post/[slug]` | Blog post |
| `/case-study` | Case studies |
| `/case-study/[slug]` | Case study |
| `/contact-us` | Contact |
| `/privacy-policy`, `/terms-and-conditions` | Legal pages |
| `/404` | Not found |

## Getting started

Requires Node.js 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview
```

## Content (Strapi)

| Variable | Purpose |
| --- | --- |
| `STRAPI_URL` | Strapi server to read content from at build time. Empty: use the snapshot in `src/data/cms/`. |
| `STRAPI_API_TOKEN` | Read-only API token, only if the Strapi Public role cannot read the collections. |
| `SITE_URL` | Public URL for canonical links, social images and the sitemap (automatic on Vercel). |

Copy `.env.example` to `.env` and fill in what you need.

- **Live CMS:** set `STRAPI_URL`; every build fetches the published blog posts and case studies.
- **Snapshot:** `npm run sync` (with `STRAPI_URL` set) saves the current Strapi content to
  `src/data/cms/*.json` and its images to `public/cms/`. Commit them and the site builds anywhere
  without a CMS.

To rebuild the site whenever content changes, add your host's deploy hook as a Strapi webhook
(Settings → Webhooks, events *entry.publish* / *entry.unpublish*).

## Project structure

```text
src/
  config/site.ts          Site name, SEO defaults, menu, per-page interaction ids
  layouts/BaseLayout.astro <head>, header, footer, scripts
  components/
    Header.astro, Footer.astro
    cms/                   Strapi-driven sections (blog cards/list/post, case study list/details, discover)
    sections/<page>/       Static page sections; sections/shared/ is reused across pages (FAQ, CTA, team, testimonials)
    ui/SliderControls.astro
  lib/strapi.ts            Strapi client + snapshot fallback, image srcset, date format
  lib/blocks.ts            Strapi rich text (Blocks) to HTML
  pages/                   Routes, sitemap.xml, robots.txt
  scripts/forms.ts         Newsletter and contact form handling
  styles/                  Theme CSS (imported in the layout, built to /_astro/*.css)
public/
  images/, videos/, cms/   Static assets; cms/ holds the snapshot's images
  js/site.js               Interaction runtime (navigation, sliders, tabs, scroll animations)
  js/main.js               Counters, smooth scrolling, CTA image trail
  js/vendor/               jQuery, GSAP, Lenis (local copies)
scripts/
  sync-strapi.mjs          `npm run sync`
  check-fingerprints.mjs   `npm run check:fingerprints` (after a build)
```

## Customising

- **Site name, SEO, menu:** `src/config/site.ts`.
- **Footer links and copy:** `src/components/Footer.astro`.
- **Page text and images:** the section components in `src/components/sections/`.
- **Colours, fonts, spacing:** CSS variables at the top of `src/styles/consultive.css`.
- **Forms:** forms without an `action` show the success message (demo mode). Add an `action`
  URL (Formspree, Basin, your own endpoint…) to a `<form>` to post the fields there.

## Deploy

Vercel, Netlify, Cloudflare Pages or any static host: build command `npm run build`, output `dist/`.
On Vercel, set the project's **Root Directory** to `Astro` and add `STRAPI_URL` (and the token if
needed) as environment variables to build from the live CMS.
