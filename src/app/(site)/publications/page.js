import Publications from '../../components/Publications'

const title = 'Publications · Carter Blair';
const description =
  'Papers by Carter Blair on social choice and AI, including pluralistic AI alignment and LLM-assisted collective decision-making, with abstracts, PDFs, code and slides.';

// Its own title, description and canonical URL: without these the page inherits the home page's from the layout
// and a crawler cannot tell the two apart. openGraph and twitter are restated in full because a page's value
// replaces the layout's rather than merging with it.
export const metadata = {
  title,
  description,
  alternates: { canonical: '/publications/' },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/publications/',
    siteName: 'Carter Blair',
    title,
    description,
    images: [{ url: '/headshot2025.jpg', width: 250, height: 250, alt: 'Carter Blair headshot' }],
  },
  twitter: {
    card: 'summary',
    title,
    description,
    images: ['/headshot2025.jpg'],
  },
};

export default function PublicationsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-paper">
      <main className="flex-1 max-w-[52rem] mx-auto p-4 min-w-0 w-full pb-12">
        <Publications />
      </main>
    </div>
  )
}
