import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import { defineApp } from '@strapi/strapi';

/** Content types the Astro site reads. Published entries are public (read-only). */
const PUBLIC_READ = ['api::blog-post.blog-post', 'api::case-study.case-study', 'api::author.author'] as const;

const MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

/**
 * Grants the Public role `find` and `findOne` on the site's content types, so the Astro build can
 * read published content without a token. Runs on every start and only adds what is missing.
 */
async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!publicRole) return;
  for (const uid of PUBLIC_READ) {
    for (const action of ['find', 'findOne']) {
      const name = `${uid}.${action}`;
      const existing = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action: name, role: publicRole.id } });
      if (!existing) {
        await strapi.db.query('plugin::users-permissions.permission').create({ data: { action: name, role: publicRole.id } });
        strapi.log.info(`[bootstrap] Public role can now ${action} ${uid}`);
      }
    }
  }
}

/**
 * Loads the theme's demo content from seed/ the first time the app starts with an empty database:
 * images go to the Media Library, then authors, blog posts and case studies are created and
 * published. It runs once: a flag in the core store keeps it from coming back after you delete
 * the demo entries. Set SEED_DEMO_CONTENT=false to start with empty collections.
 */
async function seedDemoContent(strapi: Core.Strapi) {
  if (process.env.SEED_DEMO_CONTENT === 'false') return;
  const store = strapi.store({ type: 'core', name: 'consultive' });
  if (await store.get({ key: 'demoSeeded' })) return;

  for (const uid of PUBLIC_READ) {
    if ((await strapi.documents(uid).count({})) > 0) {
      await store.set({ key: 'demoSeeded', value: true });
      return;
    }
  }

  const seedDir = path.join(strapi.dirs.app.root, 'seed');
  const dataFile = path.join(seedDir, 'data.json');
  if (!fs.existsSync(dataFile)) return;
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const uploaded = new Map<string, any>();

  /** Uploads seed/images/<file> once and returns the Media Library file. */
  async function upload(file: string, alternativeText: string) {
    if (uploaded.has(file)) return uploaded.get(file);
    const filepath = path.join(seedDir, 'images', file);
    const [result] = await strapi
      .plugin('upload')
      .service('upload')
      .upload({
        data: { fileInfo: { name: file, alternativeText } },
        files: {
          filepath,
          originalFilename: file,
          mimetype: MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
          size: fs.statSync(filepath).size,
        },
      });
    uploaded.set(file, result);
    return result;
  }

  const id = async (file: string | null | undefined, alt: string) => (file ? (await upload(file, alt)).id : null);
  const ids = async (list: string[] | undefined, alt: string) => Promise.all((list ?? []).map((f) => id(f, alt)));

  /** Rich text image nodes reference a seed file; replace it with the uploaded media object. */
  async function blocks(nodes: any[] | null | undefined, alt: string) {
    if (!nodes) return null;
    return Promise.all(
      nodes.map(async (node) => {
        if (node.type !== 'image' || !node.file) return node;
        const file = await upload(node.file, alt);
        const { file: _ignored, ...rest } = node;
        return { ...rest, image: { ...file, alternativeText: file.alternativeText ?? alt } };
      }),
    );
  }

  strapi.log.info('[seed] Loading Consultive demo content…');

  const authors = new Map<string, string>();
  for (const author of data.authors ?? []) {
    const doc = await strapi.documents('api::author.author').create({
      data: { name: author.name, avatar: await id(author.avatar, author.name) },
    });
    authors.set(author.name, doc.documentId);
  }

  for (const post of data['blog-posts'] ?? []) {
    await strapi.documents('api::blog-post.blog-post').create({
      status: 'published',
      data: {
        ...post,
        author: post.author && authors.has(post.author) ? authors.get(post.author) : null,
        thumbnailImage: await id(post.thumbnailImage, 'Blog Image'),
        bannerImage: await id(post.bannerImage, 'Blog Details Image'),
        content: await blocks(post.content, post.title),
        galleryImages: await ids(post.galleryImages, 'Blog Multi image'),
        closingContent: await blocks(post.closingContent, post.title),
      },
    });
  }

  for (const study of data['case-studies'] ?? []) {
    await strapi.documents('api::case-study.case-study').create({
      status: 'published',
      data: {
        ...study,
        thumbnailImage: await id(study.thumbnailImage, 'Discover Card Image'),
        bannerImage: await id(study.bannerImage, 'Case Study Image'),
        overview: await blocks(study.overview, study.title),
        galleryImages: await ids(study.galleryImages, 'Case Study Multi Image'),
        conclusion: await blocks(study.conclusion, study.title),
      },
    });
  }

  strapi.log.info(
    `[seed] ${authors.size} authors, ${(data['blog-posts'] ?? []).length} blog posts, ${(data['case-studies'] ?? []).length} case studies, ${uploaded.size} images`,
  );
  await store.set({ key: 'demoSeeded', value: true });
}

export default defineApp({
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
    try {
      await seedDemoContent(strapi);
    } catch (error) {
      strapi.log.error(`[seed] Demo content failed: ${(error as Error).message}`);
    }
  },
});
