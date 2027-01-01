import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CourseCard from '../components/CourseCard'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { SearchIcon } from '../components/Icons'
import { plural } from '../lib/format'
import useFetch from '../lib/useFetch'

/**
 * The course catalog. The search word and category live in the address
 * (e.g. /courses?search=python&category=1), so a filtered page can be shared or bookmarked.
 */
export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const search = params.get('search') ?? ''
  const category = params.get('category') ?? ''
  const [typed, setTyped] = useState(search)
  const [sent, setSent] = useState(search) // the last search this box put in the address
  const [seen, setSeen] = useState(search) // the address's search when we last looked

  // The address changed, and not by typing here (e.g. "Courses" in the menu): update the box
  if (search !== seen) {
    setSeen(search)
    if (search !== sent) {
      setSent(search)
      setTyped(search)
    }
  }

  // Wait until the user stops typing for 300 ms before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typed.trim() === search) return
      const next = new URLSearchParams(params)
      typed.trim() ? next.set('search', typed.trim()) : next.delete('search')
      setSent(typed.trim())
      setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [typed, search, params, setParams])

  function chooseCategory(id) {
    const next = new URLSearchParams(params)
    id ? next.set('category', id) : next.delete('category')
    setParams(next)
  }

  const query = new URLSearchParams()
  if (search) query.set('search', search)
  if (category) query.set('category', category)
  const courses = useFetch(`/courses/?${query}`)
  const categories = useFetch('/categories/')

  const chip = (active) =>
    `rounded-full px-4 py-2 text-sm font-medium transition ${
      active ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-blue-300'
    }`

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">All courses</h1>
      <p className="mt-1 text-slate-500">Every course is free. Pick one and start learning.</p>

      <div className="relative mt-6 max-w-xl">
        <svg className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Search courses…"
          className="w-full rounded-xl border-0 bg-white py-3 pl-12 pr-4 shadow-sm ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => chooseCategory('')} className={chip(!category)}>All</button>
        {categories.data?.map((c) => (
          <button key={c.id} onClick={() => chooseCategory(String(c.id))} className={chip(category === String(c.id))}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {courses.loading && <Spinner />}
        {courses.error && <ErrorBox message={courses.error} onRetry={courses.reload} />}
        {courses.data && (
          <>
            <p className="mb-4 text-sm text-slate-500">{plural(courses.data.length, 'course')} found</p>
            {courses.data.length === 0 ? (
              <EmptyState icon={SearchIcon} title="No courses match">Try another word or category.</EmptyState>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.data.map((course) => <CourseCard key={course.id} course={course} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
