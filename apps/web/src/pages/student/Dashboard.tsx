import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { studentService } from '@/services/student.service'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { Award, TrendingUp, BookOpen, Brain, ArrowRight, Zap } from 'lucide-react'
import type { DashboardData, SubjectMastery, AttemptSummary } from '@/types'
import { formatPercent } from '@/lib/utils'

export function StudentDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const dashboard = await studentService.getDashboard()
        setData(dashboard)
      } catch (error: any) {
        toast.error('Failed to load dashboard')
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  if (isLoading) {
    return <PageLoader variant="dashboard" />
  }

  const isProfileIncomplete = !data?.profile.course_id || !data?.profile.branch_id || !data?.profile.semester
  const hasNoSubjects = data?.subjects.length === 0

  if (isProfileIncomplete || hasNoSubjects) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-secondary/20 rounded-[2rem] space-y-4">
        <div className="p-6 bg-muted rounded-full opacity-30">
          <BookOpen className="h-16 w-16" />
        </div>
        <div className="text-center max-w-sm mx-auto">
          <h1 className="text-2xl font-bold">{isProfileIncomplete ? 'Set Up Your Journey' : 'Curriculum Ongoing'}</h1>
          <p className="text-muted-foreground font-medium">
            {isProfileIncomplete 
              ? 'Complete your profile to see personalized quizzes and study material for your course.'
              : 'No subjects have been assigned to your semester yet. Check back soon or contact your instructor.'}
          </p>
        </div>
        {isProfileIncomplete && <Button onClick={() => navigate('/profile')} className="rounded-full px-8">Complete Profile</Button>}
        {!isProfileIncomplete && user?.role === 'instructor' && <Button onClick={() => navigate('/instructor/upload')} className="rounded-full px-8">Upload Subjects</Button>}
      </div>
    )
  }

  const avgMastery =
    data.subjects.length > 0
      ? Math.round(data.mastery.reduce((a: number, s: SubjectMastery) => a + (s.mastery_score || 0), 0) / data.subjects.length)
      : 0

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Premium Header */}
      <section className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-primary/95 via-primary to-primary-foreground/20 p-8 text-white shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              Hello, {data.profile.name}! ✨
            </h1>
            <p className="text-primary-foreground/80 text-lg font-medium">
              You've completed <span className="text-white font-bold">{data.recentAttempts.length}</span> quizzes this week. Keep it up!
            </p>
          </div>
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
            <div className="p-3 bg-white/20 rounded-xl">
              <Award className="h-8 w-8 text-yellow-300 drop-shadow-sm" />
            </div>
            <div>
              <p className="text-xs uppercase font-bold tracking-wider opacity-70">Overall Mastery</p>
              <p className="text-3xl font-black">{formatPercent(avgMastery)}</p>
            </div>
          </div>
        </div>
        
        {/* Abstract shapes for aesthetics */}
        <div className="absolute top-[-10%] right-[-5%] h-64 w-64 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute bottom-[-20%] left-[10%] h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      </section>

      {/* Stats Grid - Glassmorphism style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Growth Progress', value: formatPercent(avgMastery), icon: TrendingUp, color: 'from-emerald-500 to-teal-600' },
          { label: 'Recent Activity', value: data.recentAttempts.length, icon: Zap, color: 'from-amber-500 to-orange-600' },
          { label: 'Course Load', value: data.subjects.length, icon: BookOpen, color: 'from-blue-500 to-indigo-600' },
          { label: 'Focus Areas', value: data.weakSubjects.length, icon: Brain, color: 'from-rose-500 to-pink-600' },
        ].map((stat, i) => (
          <Card key={i} className="group relative overflow-hidden border-none shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">{stat.label}</p>
                  <p className="text-3xl font-black">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-2xl bg-linear-to-br ${stat.color} text-white shadow-lg transform group-hover:scale-110 transition-transform`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Detailed Insights */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="rounded-[2rem] border-primary/10 shadow-xl overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl font-bold">Concept Mastery</CardTitle>
                  <CardDescription>Visualizing your expertise across subjects</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/analysis')} className="rounded-full">Full Analysis</Button>
              </div>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              {data.mastery.length > 0 ? (
                data.mastery.map((subject: SubjectMastery) => (
                  <div key={subject.subject_id} className="group space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`h-2.5 w-2.5 rounded-full ${subject.mastery_score >= 70 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        <p className="font-bold text-lg group-hover:text-primary transition-colors">{subject.subject_name}</p>
                      </div>
                      <Badge variant={subject.mastery_score >= 80 ? 'success' : 'default'} className="rounded-full px-3">
                        {formatPercent(subject.mastery_score)}
                      </Badge>
                    </div>
                    <div className="relative h-3 w-full bg-muted rounded-full overflow-hidden shadow-inner">
                      <div 
                        className={`absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out bg-linear-to-r ${
                          subject.mastery_score >= 80 ? 'from-emerald-400 to-emerald-600' : 
                          subject.mastery_score >= 50 ? 'from-blue-400 to-blue-600' : 
                          'from-rose-400 to-rose-600'
                        }`}
                        style={{ width: `${subject.mastery_score}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter text-muted-foreground pt-1">
                      <span>{subject.correct_count} Correct Hits</span>
                      <span>{subject.total_attempts} Total Attempts</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 text-center space-y-4">
                  <div className="mx-auto w-20 h-20 bg-muted rounded-full flex items-center justify-center">
                    <BookOpen className="h-10 w-10 text-muted-foreground/30" />
                  </div>
                  <p className="text-muted-foreground font-medium max-w-xs mx-auto italic">Your mastery record is blank. Let's start your learning journey with a quiz!</p>
                  <Button onClick={() => navigate('/quizzes')} className="rounded-full px-8">Browse Quizzes</Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Weak Areas Recommendation */}
          <Card className="rounded-[2rem] border-rose-100 dark:border-rose-900/30 overflow-hidden shadow-lg">
             <CardHeader className="bg-rose-50/50 dark:bg-rose-900/10 pb-4 border-b border-rose-100 dark:border-rose-900/30">
                <div className="flex items-center gap-2">
                   <div className="p-2 bg-rose-100 dark:bg-rose-900/30 rounded-lg">
                      <Brain className="h-5 w-5 text-rose-600" />
                   </div>
                   <div>
                      <CardTitle className="text-xl">Focus Optimization</CardTitle>
                      <CardDescription>Areas where you can maximize growth</CardDescription>
                   </div>
                </div>
             </CardHeader>
             <CardContent className="p-6">
                {data.weakSubjects.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {data.weakSubjects.slice(0, 4).map((subject: SubjectMastery) => (
                      <div key={subject.subject_id} className="flex items-center justify-between p-4 bg-muted/40 rounded-2xl border hover:border-rose-300 transition-all group">
                        <div className="space-y-1">
                          <p className="font-bold text-sm leading-tight">{subject.subject_name}</p>
                          <div className="flex items-center gap-2">
                             <div className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                             <p className="text-xs font-bold text-rose-600">{formatPercent(subject.mastery_score)} Mastery</p>
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          size="icon"
                          disabled={!subject.subject_id}
                          className="rounded-full shadow-sm group-hover:bg-primary group-hover:text-white transition-all h-8 w-8"
                          onClick={() => navigate(`/quizzes?subject=${subject.subject_id}`)}
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 text-center">
                     <p className="text-emerald-700 dark:text-emerald-400 font-bold">Impressive! No critical weak areas detected. You're mastering the curriculum.</p>
                  </div>
                )}
             </CardContent>
          </Card>
        </div>

        {/* Right Column: Actions & Recent */}
        <div className="space-y-8">
           <Card className="rounded-[2rem] bg-linear-to-br from-indigo-900 to-indigo-700 text-white shadow-xl overflow-hidden border-none">
              <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-amber-400" />
                    Quick Launch
                  </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <Button className="w-full justify-start gap-4 h-12 rounded-2xl bg-white/10 hover:bg-white/20 border-white/10 text-white transition-all shadow-inner" onClick={() => navigate('/quizzes')}>
                   <div className="p-1.5 bg-white/20 rounded-lg"><BookOpen className="h-4 w-4" /></div>
                   Browse Quizzes
                </Button>
                <Button className="w-full justify-start gap-4 h-12 rounded-2xl bg-white/10 hover:bg-white/20 border-white/10 text-white transition-all shadow-inner" onClick={() => navigate('/adaptive')}>
                   <div className="p-1.5 bg-white/20 rounded-lg"><Brain className="h-4 w-4" /></div>
                   Adaptive Engine
                </Button>
                <Button className="w-full justify-start gap-4 h-12 rounded-2xl bg-white/10 hover:bg-white/20 border-white/10 text-white transition-all shadow-inner" onClick={() => navigate('/analysis')}>
                   <div className="p-1.5 bg-white/20 rounded-lg"><TrendingUp className="h-4 w-4" /></div>
                   Market Stats
                </Button>
              </CardContent>
           </Card>

           <Card className="rounded-[2rem] border-primary/10 shadow-lg">
             <CardHeader className="pb-2">
               <CardTitle className="text-xl">Recent Activity</CardTitle>
               <CardDescription>Your latest quiz performances</CardDescription>
             </CardHeader>
             <CardContent className="pt-4 space-y-4">
               {data.recentAttempts.length > 0 ? (
                 <div className="space-y-4">
                   {data.recentAttempts.slice(0, 5).map((attempt: AttemptSummary) => (
                     <div key={attempt.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-2xl border border-transparent hover:border-primary/20 transition-all cursor-pointer">
                       <div className="space-y-1">
                         <p className="font-bold text-sm line-clamp-1">{attempt.quiz_title}</p>
                         <p className="text-[10px] uppercase font-bold text-muted-foreground">{new Date(attempt.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                       </div>
                       <div className="text-right">
                         <p className="text-sm font-black text-primary">
                            {attempt.score}/{attempt.total}
                         </p>
                         <div className="h-1 w-12 bg-muted rounded-full mt-1 overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${((attempt.score ?? 0) / (attempt.total || 1)) * 100}%` }} />
                         </div>
                       </div>
                     </div>
                   ))}
                 </div>
               ) : (
                 <div className="py-12 text-center text-muted-foreground italic text-sm">No activity recorded yet</div>
               )}
             </CardContent>
           </Card>
        </div>
      </div>
    </div>
  )
}
