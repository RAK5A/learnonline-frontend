import { Link } from 'react-router-dom'
import { useAuth, homeForRole } from '../auth/AuthContext'
import CourseCard from '../components/CourseCard'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { BookIcon, CheckCircleIcon, QuizIcon, TrophyIcon } from '../components/Icons'
import useFetch from '../lib/useFetch'

const FEATURES = [
  { icon: BookIcon, title: 'Learn step by step', text: 'Courses are split into units and short lessons, numbered 1.1, 1.2, 2.1…', color: 'bg-blue-50 text-blue-700' },
  { icon: QuizIcon, title: 'Quiz every lesson', text: 'Check what you learned with a quick quiz and see your score at once.', color: 'bg-violet-50 text-violet-700' },
  { icon: CheckCircleIcon, title: 'Track your progress', text: 'Tick off lessons as you go and watch your progress bar fill up.', color: 'bg-emerald-50 text-emerald-700' },
]

export default function Home() {
  const { user } = useAuth()
  const courses = useFetch('/courses/')
  const featured = useFetch('/courses/?featured=true') // picked by the Admin
  const categories = useFetch('/categories/')

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-linear-to-br from-blue-700 via-blue-600 to-violet-700 text-white">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 left-1/3 size-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-medium ring-1 ring-white/25">
            100% free · No credit card
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Learn new skills, <span className="text-amber-300">one lesson</span> at a time.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-blue-100">
            Short lessons, real code examples and a quiz after every lesson. Start learning in minutes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/courses" className="rounded-xl bg-white px-6 py-3 font-semibold text-blue-700 shadow-lg hover:bg-blue-50">
              Browse courses
            </Link>
            {user ? (
              <Link to={homeForRole(user.role)} className="rounded-xl px-6 py-3 font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">
                {user.role === 'student' ? 'Continue learning →' : 'Go to dashboard →'}
              </Link>
            ) : (
              <Link to="/register" className="rounded-xl px-6 py-3 font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">
                Create a free account →
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto -mt-10 grid max-w-6xl gap-4 px-6 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="relative rounded-2xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
            <span className={`flex size-12 items-center justify-center rounded-xl ${f.color}`}>
              <f.icon className="size-6" />
            </span>
            <h3 className="mt-4 font-bold text-slate-900">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{f.text}</p>
          </div>
        ))}
      </section>

      {/* Categories */}
      {categories.data?.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pt-16">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Explore by topic</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.data.map((c) => (
              <Link key={c.id} to={`/courses?category=${c.id}`} className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:text-blue-700 hover:ring-blue-300">
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured courses (only shown when the Admin has featured some) */}
      {featured.data?.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pt-16">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600"><TrophyIcon /></span>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Featured courses</h2>
              <p className="text-slate-500">Hand-picked by our team.</p>
            </div>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.data.slice(0, 3).map((course) => <CourseCard key={course.id} course={course} />)}
          </div>
        </section>
      )}

      {/* Newest courses */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Newest courses</h2>
            <p className="mt-1 text-slate-500">Fresh from our instructors.</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-blue-600 hover:text-blue-700">View all →</Link>
        </div>

        <div className="mt-8">
          {courses.loading && <Spinner />}
          {courses.error && <ErrorBox message={courses.error} onRetry={courses.reload} />}
          {courses.data?.length === 0 && <EmptyState title="No courses yet">Check back soon!</EmptyState>}
          {courses.data?.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.data.slice(0, 6).map((course) => <CourseCard key={course.id} course={course} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
