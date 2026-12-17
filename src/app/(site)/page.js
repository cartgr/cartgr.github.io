import Profile from '../components/Profile'
import { SelectedPublications } from '../components/Publications'

// Title and description come from the layout; this adds the one thing that must not be inherited by other pages.
// (Profile and SelectedPublications are client components themselves, so this file need not be one.)
export const metadata = {
  alternates: { canonical: '/' },
};

export default function Home() {
  return (
    <div className="bg-paper">
      <main className="max-w-[52rem] mx-auto p-4 pb-12">
        <Profile />
        <div className="mt-[43.5px]">
          <SelectedPublications />
        </div>
      </main>
    </div>
  )
}
