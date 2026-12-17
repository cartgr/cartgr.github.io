// One page per paper, generated from data/publications.json. The publications list shows every paper on a single
// URL, which gives a crawler nothing to index a paper under; here each one gets its own title, abstract and the
// citation_* tags that Google Scholar reads.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Authors, PaperLinks } from '../../../components/Publications';
import { papers, paperPath, absoluteUrl, venuesWithYear, SITE_URL } from '../../../lib/publications';

const serif = { fontFamily: 'EB Garamond, var(--font-cardo), serif' };

// Only the slugs below exist; anything else is a 404 rather than an attempt to render on demand.
export const dynamicParams = false;

export function generateStaticParams() {
  return papers.map(({ slug }) => ({ slug }));
}

const findPaper = (slug) => papers.find((paper) => paper.slug === slug);

// A thesis is not a conference paper, and both the citation tags and schema.org describe the two differently.
const isThesis = (paper) => (paper.venues || []).some((venue) => /thesis|dissertation/i.test(venue));

// The TL;DR is written to stand alone, so it is the description when there is one; otherwise the abstract's opening.
function describe(paper) {
  const text = (paper.tldr || paper.abstract || '').replace(/\s+/g, ' ').trim();
  if (text.length <= 300) return text;
  return `${text.slice(0, 300).replace(/\s+\S*$/, '')}…`;
}

export function generateMetadata({ params }) {
  const paper = findPaper(params.slug);
  if (!paper) return {};

  const title = `${paper.title} · Carter Blair`;
  const description = describe(paper);
  const url = paperPath(paper);

  return {
    title,
    description,
    authors: paper.authors.map((name) => ({ name })),
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      locale: 'en_US',
      url,
      siteName: 'Carter Blair',
      title: paper.title,
      description,
      authors: paper.authors,
    },
    twitter: { card: 'summary', title: paper.title, description },
  };
}

/* Google Scholar's tags. They are written as elements, which React hoists into <head>, rather than through
   metadata.other, because this version of Next joins an array there into one comma-separated tag and Scholar
   needs one citation_author per author, in order. */
function CitationMeta({ paper }) {
  const arxivId = paper.arxivLink?.match(/arxiv\.org\/abs\/([^?#]+)/)?.[1];
  const venue = paper.venues?.[0];

  return (
    <>
      <meta name="citation_title" content={paper.title} />
      {paper.authors.map((author) => (
        <meta key={author} name="citation_author" content={author} />
      ))}
      {paper.year && <meta name="citation_publication_date" content={paper.year} />}
      {venue && !isThesis(paper) && <meta name="citation_conference_title" content={venue} />}
      {paper.paperLink && <meta name="citation_pdf_url" content={absoluteUrl(paper.paperLink)} />}
      <meta name="citation_abstract_html_url" content={`${SITE_URL}${paperPath(paper)}`} />
      {arxivId && <meta name="citation_arxiv_id" content={arxivId} />}
    </>
  );
}

function structuredData(paper) {
  const url = `${SITE_URL}${paperPath(paper)}`;
  const venue = paper.venues?.[0];
  const sameAs = [paper.arxivLink].filter(Boolean);

  // JSON.stringify drops the undefined entries, so absent fields leave no trace.
  return {
    '@context': 'https://schema.org',
    '@type': isThesis(paper) ? 'Thesis' : 'ScholarlyArticle',
    headline: paper.title,
    name: paper.title,
    author: paper.authors.map((name) => ({
      '@type': 'Person',
      name,
      url: name === 'Carter Blair' ? SITE_URL : undefined,
    })),
    datePublished: paper.year || undefined,
    abstract: paper.abstract || undefined,
    url,
    mainEntityOfPage: url,
    publication: venue && !isThesis(paper) ? { '@type': 'PublicationEvent', name: venue } : undefined,
    encoding: paper.paperLink
      ? { '@type': 'MediaObject', contentUrl: absoluteUrl(paper.paperLink), encodingFormat: 'application/pdf' }
      : undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
  };
}

export default function PaperPage({ params }) {
  const paper = findPaper(params.slug);
  if (!paper) notFound();

  const { title, authors, alphabeticalOrder, awards, tldr, information, abstract } = paper;
  const venueLine = venuesWithYear(paper);

  return (
    <div className="flex flex-col min-h-screen bg-paper">
      <CitationMeta paper={paper} />
      {/* "<" is escaped so no title or abstract can close the script element early */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(paper)).replace(/</g, '\\u003c') }}
      />

      <main className="flex-1 max-w-[52rem] mx-auto p-4 min-w-0 w-full pb-12">
        <article>
          <p className="text-[0.85rem] text-stone-500 mb-8" style={serif}>
            <Link
              href="/publications"
              className="hover:text-stone-900 hover:underline underline-offset-[3px] decoration-stone-300"
            >
              ← All publications
            </Link>
          </p>

          <h1 className="text-[1.75rem] text-stone-900 leading-tight" style={serif}>
            {title}
          </h1>

          <p className="text-[1rem] text-stone-500 mt-3 leading-snug" style={serif}>
            <Authors authors={authors} alphabeticalOrder={alphabeticalOrder} />
          </p>

          {venueLine.length > 0 && (
            <p className="text-[0.95rem] text-stone-600 mt-2" style={serif}>
              {venueLine.join(' · ')}
            </p>
          )}

          {awards && awards.length > 0 && (
            <div className="mt-2">
              {awards.map((award) => (
                <p key={award} className="text-[0.8rem] uppercase tracking-[0.12em] text-stone-600" style={serif}>
                  {award}
                </p>
              ))}
            </div>
          )}

          {tldr && (
            <p className="mt-5 text-[1.05rem] text-stone-600 leading-relaxed" style={serif}>
              {tldr}
            </p>
          )}

          {information && information.length > 0 && (
            <div className="mt-4">
              {information.map((info) => (
                <p key={info} className="text-[0.85rem] text-stone-400 leading-snug" style={serif}>
                  {info}
                </p>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center flex-wrap text-[0.95rem] text-stone-500" style={serif}>
            <PaperLinks pub={paper} />
          </div>

          {abstract && (
            <section className="mt-12">
              <div className="flex items-center gap-4 mb-6">
                <h2 className="text-[0.8rem] uppercase tracking-[0.14em] text-stone-500 shrink-0" style={serif}>
                  Abstract
                </h2>
                <div className="h-px flex-1 bg-stone-200" />
              </div>
              <p className="text-[1.05rem] text-stone-700 leading-relaxed whitespace-pre-line" style={serif}>
                {abstract}
              </p>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
