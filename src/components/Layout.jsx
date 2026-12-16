import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

/** The frame around every page: navbar on top, the page in the middle, footer at the bottom. */
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet /> {/* the current page goes here */}
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-slate-500 sm:flex-row">
          <span>© {new Date().getFullYear()} LearnOnline</span>
          <span>Free courses and quizzes, for everyone.</span>
        </div>
      </footer>
    </div>
  )
}
