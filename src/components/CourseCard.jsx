import { Link } from 'react-router-dom'
import { plural } from '../lib/format'
import CourseCover from './CourseCover'

/** One course in a grid: cover, title, instructor, lesson count and the "Free" label. */
export default function CourseCard({ course }) {
  return (
    <Link
      to={`/courses/${course.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl hover:ring-blue-200"
    >
      <CourseCover course={course} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700">{course.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{course.description}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-sm">
          <span className="text-slate-600">
            {course.instructor_name ?? 'LearnOnline'} · {plural(course.lesson_count, 'lesson')}
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Free</span>
        </div>
      </div>
    </Link>
  )
}
