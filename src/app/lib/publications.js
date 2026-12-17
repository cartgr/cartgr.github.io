// One flat, ordered view of data/publications.json for everything that enumerates papers: the per-paper pages,
// the sitemap and llms.txt. The Publications component still reads the JSON's own grouping by year.
import data from '../data/publications.json';

export const SITE_URL = 'https://cartgr.github.io';

// Fallback for an entry with no "slug": the title up to its first colon, lowercased and hyphenated.
// An explicit "slug" in publications.json is better, because it keeps the URL fixed if the title is edited later.
const slugify = (title) =>
  title
    .split(':')[0]
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const paperSlug = (paper) => paper.slug || slugify(paper.title);

// Trailing slash to match next.config.js, so the link, the canonical URL and the sitemap all agree.
export const paperPath = (paper) => `/publications/${paperSlug(paper)}/`;

// Links in publications.json are either site-relative ("/papers/x.pdf") or already absolute.
export const isLocal = (href) => Boolean(href) && href.startsWith('/');
export const absoluteUrl = (href) => (isLocal(href) ? `${SITE_URL}${encodeURI(href)}` : href);

// A paper's venues, with its year appended only when no venue already states it ("EC 2026" does; "Master's Thesis"
// does not), so the year is never printed twice.
export function venuesWithYear(paper) {
  const venues = [...(paper.venues || [])];
  if (paper.year && !venues.some((venue) => venue.includes(paper.year))) venues.push(paper.year);
  return venues;
}

// Working papers first, then newest year first: the order of the publications page.
export const papers = [
  ...data.workingPapers.map((paper) => ({ ...paper, year: null })),
  ...Object.keys(data.publications)
    .sort((a, b) => b - a)
    .flatMap((year) => data.publications[year].map((paper) => ({ ...paper, year }))),
].map((paper) => ({ ...paper, slug: paperSlug(paper) }));

// Two papers on one URL would silently drop a page from the export, so fail the build instead.
const seen = new Set();
for (const { slug, title } of papers) {
  if (seen.has(slug)) {
    throw new Error(`publications.json: more than one paper has the slug "${slug}" (${title}). Give one an explicit "slug".`);
  }
  seen.add(slug);
}
