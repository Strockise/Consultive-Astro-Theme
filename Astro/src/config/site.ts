/**
 * Site-wide settings: name, default SEO text, social image and navigation.
 */
export const site = {
  name: 'Consultive',
  /** Appended to page titles: "About Us | Consultive". The home page uses `homeTitle`. */
  titleSuffix: 'Consultive',
  homeTitle: 'Consultive | Business Consulting Astro Theme',
  description:
    'Consultive is a modern business consulting Astro theme with clean layouts, premium visuals, and a strategic UX for agencies and startups.',
  /** Default social share image (site path or absolute URL). */
  ogImage: '/images/open-graph-image.webp',
  lang: 'en',
  email: 'hello@example.com',
};

/** Main menu (header) and the "Main pages" footer column. */
export const mainNav = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about-us' },
  { label: 'Services', href: '/service' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact-us' },
];

/**
 * Interaction ids of the original design, one per page. The interaction runtime
 * (public/js/site.js) reads them from <html data-wf-page> to run page-specific animations.
 */
export const pageIds = {
  home: '69f8175a9206ce4df6fcffa9',
  about: '69f97d14f14233e0df09b0b0',
  service: '6a0bfc99ff60883913253eaf',
  pricing: '6a0dc35fbe60814fcdb56fc9',
  blog: '6a0c1f50160846fe1f261570',
  blogPost: '69f88d49a33edc9f5270ca41',
  caseStudies: '6a0c6ed48178c3947440f04a',
  caseStudy: '6a0c589987ff8f01ef8f454e',
  contact: '6a0c354880510b6120ecea6b',
  privacy: '6a0db8cbe5a40acd687778eb',
  terms: '6a0db905769c63a3c7e886da',
  notFound: '6a0edfe52a7aeda9cfa87b6f',
} as const;

/** True when `href` is the page being rendered (used for the menu's current-page state). */
export function isCurrent(pathname: string, href: string): boolean {
  const clean = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  return clean(pathname) === clean(href);
}
