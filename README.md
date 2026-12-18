# Consultive: Business Consulting Astro Theme

A business consulting theme built with Astro, with blog posts and case studies managed in Strapi.

- **Live demo:** https://consultive-astro-theme.vercel.app
- **Repository:** https://github.com/Strockise/Consultive-Astro-Theme

| Folder | What it is |
| --- | --- |
| [`Astro/`](Astro/README.md) | The website (Astro 7). Builds on its own from a content snapshot, or reads Strapi live. |
| [`Strapi/`](Strapi/README.md) | The CMS (Strapi 5): Blog Post, Case Study and Author content types, demo content seed, MCP server enabled. |

## Quick start

```sh
# Website only (uses the bundled content snapshot)
cd Astro && npm install && npm run dev

# With the CMS
cd Strapi && npm install && cp .env.example .env   # fill in the secrets
npm run develop          # loads the demo content on first start; create your admin at http://localhost:1337/admin
# then in Astro/.env: STRAPI_URL=http://localhost:1337
```

## Deploy

On Vercel, import this repository and set **Root Directory** to `Astro`. See each folder's README.
