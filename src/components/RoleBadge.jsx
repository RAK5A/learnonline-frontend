const STYLES = {
  student: 'bg-blue-50 text-blue-700 ring-blue-200',
  instructor: 'bg-violet-50 text-violet-700 ring-violet-200',
  admin: 'bg-amber-50 text-amber-700 ring-amber-200',
}

/** "Student", "Instructor" or "Admin" as a small colored label. */
export default function RoleBadge({ role }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${STYLES[role] ?? STYLES.student}`}>
      {role}
    </span>
  )
}
