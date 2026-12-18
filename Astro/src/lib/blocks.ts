/**
 * Renders Strapi "Blocks" rich text to the HTML the original template's rich text elements
 * produced (headings, paragraphs, lists, quotes and image figures), so the existing
 * `.w-richtext` styles apply unchanged.
 */
import type { StrapiImage } from './strapi';

export interface BlockText {
  type: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}
export interface BlockLink {
  type: 'link';
  url: string;
  children: BlockText[];
}
export type BlockInline = BlockText | BlockLink;
export type BlockNode =
  | { type: 'paragraph'; children: BlockInline[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: BlockInline[] }
  | { type: 'quote'; children: BlockInline[] }
  | { type: 'code'; children: BlockInline[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: BlockNode[] }
  | { type: 'list-item'; children: BlockInline[] }
  | { type: 'image'; image: StrapiImage; align?: 'center' | 'fullwidth'; children?: BlockInline[] };

/**
 * Images up to this width are centred at their natural size; wider ones span the column.
 * An image node can override this with `align: 'center' | 'fullwidth'` (set through the API or MCP).
 */
const CENTERED_MAX_WIDTH = 600;

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(node: BlockInline): string {
  if (node.type === 'link') {
    return `<a href="${escapeHtml(node.url)}">${node.children.map(inline).join('')}</a>`;
  }
  let html = escapeHtml(node.text).replace(/\n/g, '<br>');
  if (node.code) html = `<code>${html}</code>`;
  if (node.bold) html = `<strong>${html}</strong>`;
  if (node.italic) html = `<em>${html}</em>`;
  if (node.underline) html = `<u>${html}</u>`;
  if (node.strikethrough) html = `<s>${html}</s>`;
  return html;
}

function figure(image: StrapiImage, align?: 'center' | 'fullwidth'): string {
  const img = `<img alt="${escapeHtml(image.alternativeText ?? '')}" src="${escapeHtml(image.url)}" loading="lazy">`;
  const centred = align ? align === 'center' : Boolean(image.width && image.width <= CENTERED_MAX_WIDTH);
  if (centred) {
    return `<figure class="w-richtext-figure-type-image w-richtext-align-center" data-rt-type="image" data-rt-align="center"><div>${img}</div></figure>`;
  }
  const max = image.width ? ` style="max-width:${image.width}px"` : '';
  return `<figure class="w-richtext-figure-type-image w-richtext-align-fullwidth"${max} data-rt-type="image" data-rt-align="fullwidth"><div>${img}</div></figure>`;
}

function block(node: BlockNode): string {
  switch (node.type) {
    case 'paragraph':
      return `<p>${node.children.map(inline).join('')}</p>`;
    case 'heading':
      return `<h${node.level}>${node.children.map(inline).join('')}</h${node.level}>`;
    case 'quote':
      return `<blockquote>${node.children.map(inline).join('')}</blockquote>`;
    case 'code':
      return `<pre><code>${node.children.map(inline).join('')}</code></pre>`;
    case 'list': {
      const tag = node.format === 'ordered' ? 'ol' : 'ul';
      return `<${tag}>${node.children.map(block).join('')}</${tag}>`;
    }
    case 'list-item':
      return `<li>${node.children.map(inline).join('')}</li>`;
    case 'image':
      return node.image?.url ? figure(node.image, node.align) : '';
    default:
      return '';
  }
}

export function renderBlocks(nodes: BlockNode[] | null | undefined): string {
  return (nodes ?? []).map(block).join('');
}

/** Plain text of the first paragraphs, for meta descriptions. */
export function blocksToText(nodes: BlockNode[] | null | undefined, max = 160): string {
  const text = (nodes ?? [])
    .filter((n) => n.type === 'paragraph')
    .map((n) =>
      (n as { children: BlockInline[] }).children
        .map((c) => (c.type === 'link' ? c.children.map((t) => t.text).join('') : c.text))
        .join(''),
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : text;
}
