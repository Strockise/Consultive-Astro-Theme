import type { APIRoute } from 'astro';
import { blogUrl, caseStudyUrl, getBlogPosts, getCaseStudies } from '../lib/strapi';

const STATIC_PAGES = ['/', '/about-us', '/service', '/pricing', '/blog', '/case-study', '/contact-us', '/privacy-policy', '/terms-and-conditions'];

export const GET: APIRoute = async ({ site }) => {
  const [posts, studies] = await Promise.all([getBlogPosts(), getCaseStudies()]);
  const paths = [...STATIC_PAGES, ...posts.map(blogUrl), ...studies.map(caseStudyUrl)];
  const base = site ?? new URL('http://localhost:4321');
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
