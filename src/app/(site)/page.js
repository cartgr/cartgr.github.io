"use client";

import Profile from '../components/Profile'
import { SelectedPublications } from '../components/Publications'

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
