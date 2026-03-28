import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, Lock, User, Hash, Phone, BookOpen, Loader, CheckCircle2, ShieldCheck, GraduationCap } from 'lucide-react'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    roll_no: '',
    phone: '',
    college_id: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.email || !formData.password || !formData.name || !formData.roll_no) {
      toast.error('Please fill in all required fields')
      return
    }
    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setIsLoading(true)
    try {
      await register({ ...formData, role: 'student' })
      toast.success('Registration successful!')
      navigate('/')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,87,51,0.18),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(51,102,255,0.14),transparent_50%)] px-4 py-8 sm:py-12">
      <Card className="mx-auto w-full max-w-5xl overflow-hidden border-border/60 shadow-2xl shadow-primary/10">
        <div className="grid min-h-170 lg:grid-cols-[1.05fr_1.4fr]">
          <aside className="relative hidden lg:flex flex-col justify-between bg-linear-to-br from-primary to-accent p-10 text-primary-foreground">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1 text-xs font-semibold uppercase tracking-[0.12em]">
                <GraduationCap className="h-4 w-4" />
                Parakh Student Access
              </div>
              <h1 className="mt-6 text-3xl font-semibold leading-tight">
                Create your profile and start practice sessions in minutes.
              </h1>
              <p className="mt-4 max-w-sm text-primary-foreground/90">
                Structured onboarding for students with instant access to quizzes, analytics, and adaptive recommendations.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4" />
                <span>Verified student account flow</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4" />
                <span>Secure password protection</span>
              </div>
              <div className="flex items-center gap-3">
                <BookOpen className="h-4 w-4" />
                <span>Course-ready learning workspace</span>
              </div>
            </div>
          </aside>

          <div className="bg-card/95 p-6 sm:p-8 lg:p-10">
            <CardHeader className="space-y-2 px-0 pt-0">
              <CardTitle className="text-3xl font-semibold tracking-tight">Create Account</CardTitle>
              <CardDescription className="text-sm sm:text-base">
                Join Parakh to track your progress and improve with every attempt.
              </CardDescription>
            </CardHeader>

            <CardContent className="px-0 pb-0">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="email" className="flex items-center gap-2 text-sm font-medium">
                      <Mail className="h-4 w-4" />
                      Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="student@example.edu"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="name" className="flex items-center gap-2 text-sm font-medium">
                      <User className="h-4 w-4" />
                      Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="roll_no" className="flex items-center gap-2 text-sm font-medium">
                      <Hash className="h-4 w-4" />
                      Roll Number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="roll_no"
                      type="text"
                      placeholder="23EMCAL013"
                      value={formData.roll_no}
                      onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className="flex items-center gap-2 text-sm font-medium">
                      <Lock className="h-4 w-4" />
                      Password <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                    <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="flex items-center gap-2 text-sm font-medium">
                      <Phone className="h-4 w-4" />
                      Phone Number
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="9999999999"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="college_id" className="flex items-center gap-2 text-sm font-medium">
                      <BookOpen className="h-4 w-4" />
                      College ID
                    </Label>
                    <Input
                      id="college_id"
                      type="text"
                      placeholder="MITRC"
                      value={formData.college_id}
                      onChange={(e) => setFormData({ ...formData, college_id: e.target.value })}
                      disabled={isLoading}
                      className="h-11"
                    />
                  </div>
                </div>

                <Button type="submit" className="h-11 w-full text-base" disabled={isLoading} size="lg">
                  {isLoading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                  {isLoading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  )
}
