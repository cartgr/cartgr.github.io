import { papers, paperPath, isLocal, absoluteUrl, SITE_URL } from './lib/publications';

export default function sitemap() {
  const baseUrl = SITE_URL;

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${baseUrl}/publications/`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // One page per paper, then the PDFs hosted here. Neither gets a lastModified: the only date available at
    // build time is the build's own, and a date that moves on every deploy teaches crawlers to ignore it.
    ...papers.map((paper) => ({
      url: `${baseUrl}${paperPath(paper)}`,
      changeFrequency: 'yearly',
      priority: 0.7,
    })),
    ...papers
      .filter((paper) => isLocal(paper.paperLink))
      .map((paper) => ({
        url: absoluteUrl(paper.paperLink),
        changeFrequency: 'yearly',
        priority: 0.6,
      })),
  ];
}
