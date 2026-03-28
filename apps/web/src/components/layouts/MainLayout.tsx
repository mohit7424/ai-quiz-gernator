import { useAuth } from '@/contexts/AuthContext'
import { useLocation, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/shared/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BookOpen, BarChart3, LogOut, User } from 'lucide-react'

interface MainLayoutProps {
  children: React.ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isAdmin = user?.role === 'admin'
  const isInstructor = user?.role === 'instructor'
  const homeRoute = isAdmin ? '/admin' : isInstructor ? '/instructor' : '/'

  return (
    <div className="flex h-screen flex-col overflow-x-hidden bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          {/* Logo */}
          <div className="flex cursor-pointer items-center gap-2" onClick={() => navigate(homeRoute)}>
            <BookOpen className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold hidden sm:block">Parakh</h1>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle />

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {user?.name
                        ?.split(' ')
                        .map((n: string) => n[0])
                        .join('')
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div>
                    <p className="font-semibold">{user?.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/admin')}>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Admin Dashboard
                    </DropdownMenuItem>
                  </>
                )}
                {isInstructor && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/instructor')}>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Instructor Dashboard
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Nav Tabs for Student */}
        {user?.role === 'student' && (
          <>
            <Separator className="hidden md:block" />
            <div className="hidden md:flex gap-1 px-4 py-2 overflow-x-auto sm:px-6">
              <NavLink to="/" label="Dashboard" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/quizzes" label="Quizzes" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/adaptive" label="Adaptive" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/analysis" label="Analysis" currentPath={location.pathname} fullWidth={false} />
            </div>
          </>
        )}

        {/* Nav Tabs for Admin */}
        {isAdmin && (
          <>
            <Separator className="hidden md:block" />
            <div className="hidden md:flex gap-1 px-4 py-2 overflow-x-auto sm:px-6">
              <NavLink to="/admin" label="Dashboard" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/admin/instructors" label="Manage Instructors" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/admin/hierarchy" label="Manage Hierarchy" currentPath={location.pathname} fullWidth={false} />
            </div>
          </>
        )}

        {/* Nav Tabs for Instructor */}
        {isInstructor && (
          <>
            <Separator className="hidden md:block" />
            <div className="hidden md:flex gap-1 px-4 py-2 overflow-x-auto sm:px-6">
              <NavLink to="/instructor" label="Dashboard" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/instructor/upload" label="Upload Questions" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/instructor/question-banks" label="Question Banks" currentPath={location.pathname} fullWidth={false} />
              <NavLink to="/instructor/categories" label="Merge & Create Quiz" currentPath={location.pathname} fullWidth={false} />
            </div>
          </>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        <div className="container mx-auto px-4 py-6 sm:px-6 max-w-7xl">{children}</div>
      </main>

      {user?.role === 'student' && (
        <MobileBottomNav>
          <NavLink to="/" label="Dashboard" currentPath={location.pathname} fullWidth />
          <NavLink to="/quizzes" label="Quizzes" currentPath={location.pathname} fullWidth />
          <NavLink to="/adaptive" label="Adaptive" currentPath={location.pathname} fullWidth />
          <NavLink to="/analysis" label="Analysis" currentPath={location.pathname} fullWidth />
        </MobileBottomNav>
      )}

      {isAdmin && (
        <MobileBottomNav>
          <NavLink to="/admin" label="Dashboard" currentPath={location.pathname} fullWidth />
          <NavLink to="/admin/instructors" label="Instructors" currentPath={location.pathname} fullWidth />
          <NavLink to="/admin/hierarchy" label="Hierarchy" currentPath={location.pathname} fullWidth />
        </MobileBottomNav>
      )}

      {isInstructor && (
        <MobileBottomNav>
          <NavLink to="/instructor" label="Dashboard" currentPath={location.pathname} fullWidth />
          <NavLink to="/instructor/upload" label="Upload" currentPath={location.pathname} fullWidth />
          <NavLink to="/instructor/question-banks" label="Banks" currentPath={location.pathname} fullWidth />
          <NavLink to="/instructor/categories" label="Merge Quiz" currentPath={location.pathname} fullWidth />
        </MobileBottomNav>
      )}
    </div>
  )
}

function MobileBottomNav({ children }: { children: React.ReactNode }) {
  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0px)' }}
    >
      <div className="grid grid-cols-3 sm:grid-cols-4 items-center gap-1 px-3 py-2">{children}</div>
    </nav>
  )
}

function NavLink({
  to,
  label,
  currentPath,
  fullWidth,
}: {
  to: string
  label: string
  currentPath: string
  fullWidth?: boolean
}) {
  const navigate = useNavigate()
  const isActive = currentPath === to

  return (
    <Button
      variant={isActive ? 'default' : 'ghost'}
      size="sm"
      onClick={() => navigate(to)}
      className={`${fullWidth ? 'w-full' : ''} min-w-0 whitespace-nowrap`}
    >
      {label}
    </Button>
  )
}
