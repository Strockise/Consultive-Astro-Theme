# Consultive: Strapi CMS

The content backend for the Consultive Astro theme (Strapi 5, SQLite by default).

## Setup

Requires Node.js 22 or newer.

```sh
npm install
cp .env.example .env     # then replace every "tobemodified" value with a random secret
npm run develop          # admin panel: http://localhost:1337/admin
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`
(`APP_KEYS` takes two or more, comma separated).

On first start, create your administrator in the admin panel. On every start the project gives the
Public role read-only access (`find`, `findOne`) to the content types below, so the Astro site can
read published content without a token (see `src/index.ts`).

## Content types

| Type | Used for | Fields |
| --- | --- | --- |
| **Blog Post** (`/api/blog-posts`) | Blog page, home "latest news", `/blog-post/[slug]` | `title`, `slug` (from title), `publishedDate`, `readTime` (e.g. "5 Minute read"), `author` (→ Author), `thumbnailImage` (cards), `bannerImage` (post header), `content` (rich text), `galleryImages` (shown after the content), `closingContent` (rich text after the gallery) |
| **Case Study** (`/api/case-studies`) | Case study page, home "Discover the Difference", `/case-study/[slug]` | `title` (card title), `slug`, `projectName` (detail page heading), `primaryTag`, `secondaryTag`, `year`, `category`, `client`, `location`, `thumbnailImage` (discover cards), `bannerImage` (case study list + detail header), `overview` (rich text), `galleryImages`, `conclusion` (rich text) |
| **Author** (`/api/authors`) | Blog post byline | `name`, `avatar`; one author has many blog posts |

Blog posts and case studies use Draft & Publish: only published entries appear on the site. Both are
listed newest first (by creation date). In rich text, images up to 600px wide are shown centred at
their natural size; wider images span the content column. To override this for one image, give
its block an `align` of `"center"` or `"fullwidth"` through the REST or content-manager API (the
admin editor and the MCP tools do not expose this field, and saving the entry there removes it).

## Demo content

On the first start with an empty database, the demo content in `seed/` (8 blog posts, 5 case
studies, 1 author and their images) is loaded: images go to the Media Library, then every entry is
created and published. It runs once; it is skipped when any collection already has entries. Set
`SEED_DEMO_CONTENT=false` to start with an empty CMS.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled
(`mcp.enabled` in `config/server.ts`; turn it off with `MCP_ENABLED=false`). AI clients can list,
create, update, publish and unpublish blog posts, case studies and authors, and manage the Media
Library, at `POST /mcp`.

1. In the admin panel, create an **Admin token** (Settings → Admin tokens) with the permissions the
   AI client should have (for example read/create/update/publish on Blog Post and Case Study).
2. Connect your client, e.g. Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
   ```

The tools exposed follow the token's permissions: `list_blog-post`, `get_blog-post`,
`create_blog-post`, `update_blog-post`, `publish_blog-post`, the same for `case-study` and
`author`, plus `media_*` tools.

## Deploy

Any Node host works: Strapi Cloud, Railway, Render, a VPS. For production:

- set `NODE_ENV=production`, the secrets from `.env.example`, and `PUBLIC_URL` (the public URL of the server);
- use PostgreSQL or MySQL (`DATABASE_CLIENT` and the `DATABASE_*` variables) and a persistent upload
  provider (S3, Cloudinary…), since most hosts wipe the local disk on redeploy (Strapi Cloud
  provides both);
- `npm run build` then `npm run start`.

Then set `STRAPI_URL` in the Astro project, and add a webhook (Settings → Webhooks) to your site's
deploy hook so publishing an entry rebuilds the site.
