import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { initTheme } from '@/store/theme.store'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { MainLayout } from '@/components/layouts/MainLayout'
import { PageLoader } from '@/components/shared/PageLoader'

// Auth Pages
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'

// Student Pages
import { StudentDashboard } from '@/pages/student/Dashboard'
import { QuizzesPage } from '@/pages/student/QuizzesPage'
import { QuizAttemptPage } from '@/pages/student/QuizAttemptPage'
import { AnalysisPage } from '@/pages/student/AnalysisPage'
import { AdaptiveQuizPage } from '@/pages/student/AdaptiveQuizPage'
import { AdaptiveQuizViewPage } from '@/pages/student/AdaptiveQuizViewPage'
import { ProfilePage } from '@/pages/student/ProfilePage'

// Admin Pages
import { AdminDashboard } from '@/pages/admin/Dashboard'
import { InstructorManagementPage } from '@/pages/admin/InstructorManagementPage'
import { HierarchyManagementPage } from '@/pages/admin/HierarchyManagementPage'

// Instructor Pages
import { InstructorDashboard } from '@/pages/instructor/Dashboard'
import { UploadCsvPage } from '@/pages/admin/UploadCsvPage'
import { CategoriesPage } from '@/pages/admin/CategoriesPage'
import { QuestionBankManagerPage } from '@/pages/instructor/QuestionBankManagerPage'

function App() {
  useEffect(() => {
    initTheme()
  }, [])

  const { isLoading } = useAuth()

  if (isLoading) {
    return <PageLoader variant="auth" />
  }

  return (
    <>
      <Router>
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Student Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <StudentDashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/quizzes"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <QuizzesPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/quiz/:quizId"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <QuizAttemptPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/adaptive"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <AdaptiveQuizPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/adaptive-quiz-view"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <AdaptiveQuizViewPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/analysis"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <AnalysisPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute requiredRole="student">
                <MainLayout>
                  <ProfilePage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <MainLayout>
                  <AdminDashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/instructors"
            element={
              <ProtectedRoute requiredRole="admin">
                <MainLayout>
                  <InstructorManagementPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/hierarchy"
            element={
              <ProtectedRoute requiredRole="admin">
                <MainLayout>
                  <HierarchyManagementPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          {/* Protected Instructor Routes */}
          <Route
            path="/instructor"
            element={
              <ProtectedRoute requiredRole="instructor">
                <MainLayout>
                  <InstructorDashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/instructor/upload"
            element={
              <ProtectedRoute requiredRole="instructor">
                <MainLayout>
                  <UploadCsvPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/instructor/question-banks"
            element={
              <ProtectedRoute requiredRole="instructor">
                <MainLayout>
                  <QuestionBankManagerPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/instructor/categories"
            element={
              <ProtectedRoute requiredRole="instructor">
                <MainLayout>
                  <CategoriesPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      <Toaster theme="system" richColors position="top-center" />
    </>
  )
}

export default App