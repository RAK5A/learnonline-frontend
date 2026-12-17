import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import { Spinner } from './components/Feedback'
import Layout from './components/Layout'
import { Login, Register } from './pages/AuthPages'
import Catalog from './pages/Catalog'
import ComingSoon from './pages/ComingSoon'
import CourseDetail from './pages/CourseDetail'
import Home from './pages/Home'
import MyLearning from './pages/MyLearning'
import NotFound from './pages/NotFound'
import QuizPage from './pages/QuizPage'

// Loaded only when first opened: the player brings the Markdown and code-color
// libraries, which visitors browsing the catalog never need.
const CoursePlayer = lazy(() => import('./pages/CoursePlayer'))

const STUDENT = ['student']
const INSTRUCTOR = ['instructor', 'admin']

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

        {/* Students */}
        <Route path="/my-learning" element={<ProtectedRoute roles={STUDENT}><MyLearning /></ProtectedRoute>} />
        <Route
          path="/learn/:courseId"
          element={
            <ProtectedRoute roles={STUDENT}>
              <Suspense fallback={<Spinner />}><CoursePlayer /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/learn/:courseId/quiz/:lessonId" element={<ProtectedRoute roles={STUDENT}><QuizPage /></ProtectedRoute>} />

        {/* Instructors and the Admin (Phase 5) */}
        <Route path="/instructor" element={<ProtectedRoute roles={INSTRUCTOR}><ComingSoon title="Instructor dashboard" phase={5} /></ProtectedRoute>} />

        {/* Anything else: never a blank page */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
