import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import { Spinner } from './components/Feedback'
import Layout from './components/Layout'
import { Login, Register } from './pages/AuthPages'
import Catalog from './pages/Catalog'
import AdminPanel from './pages/admin/AdminPanel'
import AdminUserDetail from './pages/admin/AdminUserDetail'
import CourseDetail from './pages/CourseDetail'
import Home from './pages/Home'
import Logout from './pages/Logout'
import CourseEditor from './pages/instructor/CourseEditor'
import CourseStudents from './pages/instructor/CourseStudents'
import InstructorDashboard from './pages/instructor/InstructorDashboard'
import QuizBuilder from './pages/instructor/QuizBuilder'
import MyLearning from './pages/MyLearning'
import NotFound from './pages/NotFound'
import QuizPage from './pages/QuizPage'

// Loaded only when first opened: these bring the Markdown and code-color
// libraries, which visitors browsing the catalog never need.
const CoursePlayer = lazy(() => import('./pages/CoursePlayer'))
const LessonEditor = lazy(() => import('./pages/instructor/LessonEditor'))

/** Only these roles may open the page; the lazy pages also get a spinner while loading. */
function Only({ roles, children }) {
  return (
    <ProtectedRoute roles={roles}>
      <Suspense fallback={<Spinner />}>{children}</Suspense>
    </ProtectedRoute>
  )
}

const STUDENT = ['student']
const INSTRUCTOR = ['instructor', 'admin']
const ADMIN = ['admin']

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/courses" element={<Catalog />} />
        <Route path="/courses/:id" element={<CourseDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/logout" element={<Logout />} />

        {/* Students */}
        <Route path="/my-learning" element={<Only roles={STUDENT}><MyLearning /></Only>} />
        <Route path="/learn/:courseId" element={<Only roles={STUDENT}><CoursePlayer /></Only>} />
        <Route path="/learn/:courseId/quiz/:lessonId" element={<Only roles={STUDENT}><QuizPage /></Only>} />

        {/* Instructors and the Admin */}
        <Route path="/instructor" element={<Only roles={INSTRUCTOR}><InstructorDashboard /></Only>} />
        <Route path="/instructor/courses/:id" element={<Only roles={INSTRUCTOR}><CourseEditor /></Only>} />
        <Route path="/instructor/courses/:id/students" element={<Only roles={INSTRUCTOR}><CourseStudents /></Only>} />
        <Route path="/instructor/courses/:id/lessons/:lessonId" element={<Only roles={INSTRUCTOR}><LessonEditor /></Only>} />
        <Route path="/instructor/courses/:id/lessons/:lessonId/quiz" element={<Only roles={INSTRUCTOR}><QuizBuilder /></Only>} />

        {/* The Admin only */}
        <Route path="/admin-panel" element={<Only roles={ADMIN}><AdminPanel /></Only>} />
        <Route path="/admin-panel/users/:id" element={<Only roles={ADMIN}><AdminUserDetail /></Only>} />

        {/* Anything else: never a blank page */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
