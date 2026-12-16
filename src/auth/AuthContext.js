import { createContext, useContext } from 'react'

// Shared login state. AuthProvider fills it in; any component reads it with useAuth().
export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

// Where each role lands after logging in
export function homeForRole(role) {
  return role === 'student' ? '/my-learning' : '/instructor'
}
