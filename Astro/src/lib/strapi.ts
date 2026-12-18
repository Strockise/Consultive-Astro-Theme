/**
 * Strapi data layer for the Blog Post and Case Study collections.
 *
 * - With `STRAPI_URL` set, every build reads published entries from the Strapi REST API.
 * - Without it, the build uses the snapshot in `src/data/cms/` (written by `npm run sync`),
 *   so the theme builds and deploys anywhere, even when no Strapi server is reachable.
 *
 * Both collections are listed newest first (`createdAt`), like the original design.
 */
import blogSnapshot from '../data/cms/blog-posts.json';
import caseStudySnapshot from '../data/cms/case-studies.json';
import type { BlockNode } from './blocks';

export interface StrapiImageFormat {
  url: string;
  width: number;
  height: number;
}

export interface StrapiImage {
  url: string;
  alternativeText?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Partial<Record<'thumbnail' | 'small' | 'medium' | 'large', StrapiImageFormat>> | null;
}

interface Entry {
  documentId: string;
  slug: string;
}

export interface Author {
  name: string;
  avatar?: StrapiImage | null;
}

export interface BlogPost extends Entry {
  title: string;
  publishedDate: string;
  readTime?: string | null;
  author?: Author | null;
  thumbnailImage?: StrapiImage | null;
  bannerImage?: StrapiImage | null;
  content?: BlockNode[] | null;
  galleryImages?: StrapiImage[] | null;
  closingContent?: BlockNode[] | null;
}

export interface CaseStudy extends Entry {
  title: string;
  projectName: string;
  primaryTag?: string | null;
  secondaryTag?: string | null;
  year?: string | null;
  category?: string | null;
  client?: string | null;
  location?: string | null;
  thumbnailImage?: StrapiImage | null;
  bannerImage?: StrapiImage | null;
  overview?: BlockNode[] | null;
  galleryImages?: StrapiImage[] | null;
  conclusion?: BlockNode[] | null;
}

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN ?? '';
const PAGE_SIZE = 100;

/**
 * Per collection: what to populate (Strapi 5 populates nothing by default), the media fields and
 * rich text fields to normalise, and the sort order. Kept in sync with scripts/sync-strapi.mjs.
 */
export const COLLECTIONS = {
  'blog-posts': {
    populate: ['thumbnailImage', 'bannerImage', 'galleryImages', 'author.avatar'],
    media: ['thumbnailImage', 'bannerImage', 'galleryImages'],
    blocks: ['content', 'closingContent'],
    sort: ['createdAt:desc', 'id:desc'],
  },
  'case-studies': {
    populate: ['thumbnailImage', 'bannerImage', 'galleryImages'],
    media: ['thumbnailImage', 'bannerImage', 'galleryImages'],
    blocks: ['overview', 'conclusion'],
    sort: ['createdAt:desc', 'id:desc'],
  },
} as const;
type Collection = keyof typeof COLLECTIONS;

/** `author.avatar` -> populate[author][populate][avatar]=true */
function populateParams(url: URL, paths: readonly string[]) {
  for (const p of paths) {
    const [first, ...rest] = p.split('.');
    const key = `populate[${first}]` + rest.map((r) => `[populate][${r}]`).join('');
    url.searchParams.set(key, 'true');
  }
}

/** Strapi's local upload provider returns site-relative URLs; make them absolute. */
function absoluteMedia(image: StrapiImage | null | undefined): StrapiImage | null {
  if (!image?.url) return null;
  const abs = (url: string) => (url.startsWith('/') ? `${STRAPI_URL}${url}` : url);
  const formats = image.formats
    ? Object.fromEntries(Object.entries(image.formats).map(([key, f]) => [key, f && { ...f, url: abs(f.url) }]))
    : null;
  return { url: abs(image.url), alternativeText: image.alternativeText, width: image.width, height: image.height, formats };
}

function normalise(entry: Record<string, any>, collection: Collection) {
  const { media, blocks } = COLLECTIONS[collection];
  const copy: Record<string, any> = { ...entry };
  for (const field of media) {
    copy[field] = Array.isArray(copy[field]) ? copy[field].map(absoluteMedia).filter(Boolean) : absoluteMedia(copy[field]);
  }
  for (const field of blocks) {
    copy[field] = (copy[field] as BlockNode[] | null)?.map((node) =>
      node.type === 'image' ? { ...node, image: absoluteMedia(node.image) ?? node.image } : node,
    );
  }
  if (copy.author) copy.author = { ...copy.author, avatar: absoluteMedia(copy.author.avatar) };
  return copy;
}

async function fetchCollection<T extends Entry>(collection: Collection): Promise<T[]> {
  const { populate, sort } = COLLECTIONS[collection];
  const entries: Record<string, any>[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    populateParams(url, populate);
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    });
    if (!response.ok) {
      throw new Error(
        `Strapi request failed (${response.status} ${response.statusText}) for ${url.pathname}. Check STRAPI_URL and STRAPI_API_TOKEN.`,
      );
    }
    const body = (await response.json()) as { data: Record<string, any>[]; meta: { pagination: { pageCount: number } } };
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return entries.map((entry) => normalise(entry, collection) as T);
}

const cache = new Map<string, Promise<unknown[]>>();

function load<T extends Entry>(collection: Collection, snapshot: unknown): Promise<T[]> {
  if (!cache.has(collection)) {
    cache.set(collection, STRAPI_URL ? fetchCollection<T>(collection) : Promise.resolve(snapshot as T[]));
  }
  return cache.get(collection) as Promise<T[]>;
}

export const getBlogPosts = () => load<BlogPost>('blog-posts', blogSnapshot);
export const getCaseStudies = () => load<CaseStudy>('case-studies', caseStudySnapshot);

export const blogUrl = (post: Pick<BlogPost, 'slug'>) => `/blog-post/${post.slug}`;
export const caseStudyUrl = (study: Pick<CaseStudy, 'slug'>) => `/case-study/${study.slug}`;

/** Footer "details" links: the first entry of each collection. */
export async function getDetailLinks() {
  const [[post], [study]] = await Promise.all([getBlogPosts(), getCaseStudies()]);
  return {
    blog: post ? blogUrl(post) : '/blog',
    caseStudy: study ? caseStudyUrl(study) : '/case-study',
  };
}

/** `srcset` built from the image's Strapi formats (500px and wider) plus the original file. */
export function srcset(image: StrapiImage | null | undefined): string | undefined {
  if (!image?.url) return undefined;
  const candidates = Object.values(image.formats ?? {})
    .filter((f): f is StrapiImageFormat => Boolean(f?.url && f.width))
    .filter((f) => f.width >= 500 && (!image.width || f.width < image.width))
    .sort((a, b) => a.width - b.width)
    .map((f) => `${f.url} ${f.width}w`);
  if (!candidates.length) return undefined;
  if (image.width) candidates.push(`${image.url} ${image.width}w`);
  return candidates.join(', ');
}

/** "November 4, 2025", the date format of the original blog cards and posts. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '';
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
