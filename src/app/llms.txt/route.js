// /llms.txt: a plain-text index of the papers for AI agents, in the llmstxt.org shape (a title, a summary, then
// sections of links). It is emitted at build time from the same publications.json the site renders, so a paper
// added there appears here with no further step.
import { papers, paperPath, absoluteUrl, venuesWithYear, SITE_URL } from '../lib/publications';

export const dynamic = 'force-static';

const SUMMARY =
  'PhD student in Computer Science at Harvard University (EconCS group), supervised by Ariel Procaccia and Milind Tambe. ' +
  'Research on the two-way relationship between social choice theory and AI: applying social choice principles to ' +
  'pluralistic AI alignment, and using AI, particularly LLMs, to improve collective decision-making.';

const ELSEWHERE = [
  ['Google Scholar', 'https://scholar.google.com/citations?user=aQ80XM8AAAAJ&hl=en'],
  ['GitHub', 'https://github.com/cartgr'],
];

const LINKS = [
  ['paperLink', 'PDF'],
  ['arxivLink', 'arXiv'],
  ['codeLink', 'Code'],
  ['presentationLink', 'Slides'],
  ['modelLink', 'Model'],
];

const pageUrl = (paper) => `${SITE_URL}${paperPath(paper)}`;
const venueLine = (paper) => venuesWithYear(paper).join('; ');
// Abstracts are stored with their own line breaks in places; one paragraph each keeps the file easy to parse.
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

function indexEntry(paper) {
  const facts = [paper.authors.join(', '), venueLine(paper)].filter(Boolean).join('. ');
  return `- [${paper.title}](${pageUrl(paper)}): ${facts}.${paper.tldr ? ` ${oneLine(paper.tldr)}` : ''}`;
}

function abstractEntry(paper) {
  const lines = [
    `### ${paper.title}`,
    '',
    `- Authors: ${paper.authors.join(', ')}${paper.alphabeticalOrder ? ' (alphabetical order)' : ''}`,
  ];
  if (venueLine(paper)) lines.push(`- Venue: ${venueLine(paper)}`);
  for (const award of paper.awards || []) lines.push(`- Award: ${award}`);
  lines.push(`- Page: ${pageUrl(paper)}`);
  for (const [key, label] of LINKS) {
    if (paper[key]) lines.push(`- ${label}: ${absoluteUrl(paper[key])}`);
  }
  if (paper.abstract) lines.push('', oneLine(paper.abstract));
  return lines.join('\n');
}

function body() {
  return [
    '# Carter Blair',
    '',
    `> ${SUMMARY}`,
    '',
    `Every paper below has its own page with the abstract and links. The full list is at ${SITE_URL}/publications/.`,
    '',
    '## Publications',
    '',
    ...papers.map(indexEntry),
    '',
    '## Abstracts',
    '',
    papers.map(abstractEntry).join('\n\n'),
    '',
    '## Elsewhere',
    '',
    ...ELSEWHERE.map(([label, url]) => `- [${label}](${url})`),
    '',
  ].join('\n');
}

export function GET() {
  return new Response(body(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
