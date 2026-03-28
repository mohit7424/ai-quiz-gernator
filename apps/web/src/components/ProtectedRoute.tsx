import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { PageLoader } from '@/components/shared/PageLoader'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: 'student' | 'instructor' | 'admin'
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return <PageLoader variant="auth" />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && user.role !== requiredRole) {
    const redirectPath = 
      user.role === 'admin' ? '/admin' :
      user.role === 'instructor' ? '/instructor' :
      '/'
    return <Navigate to={redirectPath} replace />
  }

  return <>{children}</>
}
