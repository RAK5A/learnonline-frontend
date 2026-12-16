import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import { Login, Register } from './pages/AuthPages'
import Catalog from './pages/Catalog'
import ComingSoon from './pages/ComingSoon'
import CourseDetail from './pages/CourseDetail'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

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

        {/* Students (Phase 4) */}
        <Route path="/my-learning" element={<ProtectedRoute roles={STUDENT}><ComingSoon title="My learning" phase={4} /></ProtectedRoute>} />
        <Route path="/learn/:courseId" element={<ProtectedRoute roles={STUDENT}><ComingSoon title="Course player" phase={4} /></ProtectedRoute>} />

        {/* Instructors and the Admin (Phase 5) */}
        <Route path="/instructor" element={<ProtectedRoute roles={INSTRUCTOR}><ComingSoon title="Instructor dashboard" phase={5} /></ProtectedRoute>} />

        {/* Anything else: never a blank page */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
