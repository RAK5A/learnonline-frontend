// A course's cover: its uploaded picture if it has one, otherwise a generated
// colorful gradient with the course's first letter. The same course always gets
// the same colors, because they're picked by its id.
import { mediaUrl } from '../lib/api'

const GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-violet-500 to-fuchsia-600',
  'from-emerald-500 to-teal-600',
  'from-amber-400 to-orange-500',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-blue-600',
  'from-indigo-500 to-violet-600',
  'from-teal-500 to-cyan-600',
]

export default function CourseCover({ course, size = 'md' }) {
  const gradient = GRADIENTS[(course.id ?? 0) % GRADIENTS.length]
  const letter = course.title?.trim()[0]?.toUpperCase() ?? '?'
  const sizes = {
    md: 'h-36 text-6xl',
    lg: 'h-56 text-8xl',
  }

  return (
    <div className={`relative overflow-hidden bg-linear-to-br ${gradient} ${sizes[size]}`}>
      {course.cover_image ? (
        <img src={mediaUrl(course.cover_image)} alt={course.title} className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          {/* Decorative circles */}
          <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/15" />
          <div className="absolute -bottom-10 -left-6 size-28 rounded-full bg-white/10" />
          <span className="absolute inset-0 flex items-center justify-center font-black text-white/90 drop-shadow-sm">
            {letter}
          </span>
        </>
      )}
      {course.category && (
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {course.category.name}
        </span>
      )}
    </div>
  )
}
