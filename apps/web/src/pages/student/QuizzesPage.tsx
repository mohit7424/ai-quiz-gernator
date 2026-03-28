import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { quizService } from '@/services/quiz.service'
import { studentService } from '@/services/student.service'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { BookOpen, Play, Zap } from 'lucide-react'
import type { Quiz, Subject } from '@/types'

export function QuizzesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const subjectFilter = searchParams.get('subject')

  const [quizzes, setQuizzes] = useState<(Quiz & { subject?: Subject })[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [selectedSubject, setSelectedSubject] = useState<string | null>(subjectFilter)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)
        const [allQuizzes, allSubjects] = await Promise.all([
          quizService.getQuizzes(),
          studentService.getSubjects(),
        ])
        setQuizzes(allQuizzes)
        setSubjects(allSubjects)
      } catch (error: any) {
        toast.error('Failed to load quizzes')
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  if (isLoading) {
    return <PageLoader variant="list" />
  }

  const filteredQuizzes = selectedSubject
    ? quizzes.filter((q) => q.subject_id === selectedSubject)
    : quizzes

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-top-4 duration-700">
      {/* Premium Header */}
      <section className="relative overflow-hidden rounded-[2.5rem] bg-linear-to-r from-indigo-600 to-blue-700 p-10 text-white shadow-2xl">
        <div className="relative z-10 space-y-3">
          <h1 className="text-4xl font-black md:text-5xl">Learning Center</h1>
          <p className="text-blue-100 text-lg max-w-xl font-medium">
            Personalized practice paths to master your curriculum. Choose a subject and start your next challenge.
          </p>
        </div>
        <div className="absolute top-0 right-0 p-8 opacity-20">
           <BookOpen className="h-40 w-40" />
        </div>
      </section>

      {/* Modern Filter System */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
           <h2 className="text-2xl font-bold flex items-center gap-2">
              <Zap className="h-6 w-6 text-primary" />
              Available Paths
           </h2>
           <span className="text-sm font-bold text-muted-foreground uppercase tracking-widest bg-muted px-4 py-1 rounded-full">
              {filteredQuizzes.length} Quizzes Found
           </span>
        </div>

        {subjects.length > 0 && (
          <div className="flex flex-wrap gap-2 py-2">
            <Button
              variant={selectedSubject === null ? 'default' : 'secondary'}
              className={`rounded-full px-6 transition-all ${selectedSubject === null ? 'shadow-lg shadow-primary/20 scale-105' : ''}`}
              onClick={() => setSelectedSubject(null)}
            >
              All Knowledge
            </Button>
            {subjects.map((subject) => (
              <Button
                key={subject.id}
                variant={selectedSubject === subject.id ? 'default' : 'secondary'}
                className={`rounded-full px-6 transition-all ${selectedSubject === subject.id ? 'shadow-lg shadow-primary/20 scale-105' : ''}`}
                onClick={() => setSelectedSubject(subject.id)}
              >
                {subject.name}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Quizzes Grid - Premium Card Style */}
      {filteredQuizzes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredQuizzes.map((quiz, i) => (
            <Card 
               key={quiz.id} 
               className="group flex flex-col border-none shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 rounded-[2rem] overflow-hidden bg-card/50 backdrop-blur-sm"
               style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="h-32 bg-linear-to-br from-primary/10 to-primary/5 p-6 flex items-end justify-between relative overflow-hidden">
                 {quiz.subject && (
                    <Badge variant="secondary" className="rounded-xl px-4 py-1.5 font-bold shadow-sm z-10 backdrop-blur-md bg-white/40 dark:bg-black/40">
                       {quiz.subject.name}
                    </Badge>
                 )}
                 <div className="absolute top-[-20%] right-[-10%] h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
              </div>
              <CardHeader className="p-8 pb-4">
                 <div className="space-y-4">
                    <CardTitle className="text-xl font-black leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                       {quiz.title}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-xs font-black uppercase tracking-widest text-muted-foreground">
                       <span className="flex items-center gap-1.5">
                          <Play className="h-4 w-4 text-emerald-500" />
                          {quiz.type || 'Practice'}
                       </span>
                       <span className="h-1 w-1 bg-muted rounded-full" />
                       <span className="flex items-center gap-1.5">
                          <BookOpen className="h-4 w-4 text-primary" />
                          {quiz.total_questions || 0} Sets
                       </span>
                    </div>
                 </div>
              </CardHeader>
              <CardContent className="p-8 pt-0 flex flex-col justify-end">
                <Button
                  className="w-full h-12 rounded-2xl text-lg font-bold shadow-lg hover:shadow-primary/30 transition-all opacity-90 group-hover:opacity-100"
                  onClick={() => navigate(`/quiz/${quiz.id}`)}
                >
                  Embark Journey
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-32 bg-muted/20 border-2 border-dashed rounded-[3rem] space-y-6">
          <div className="p-6 bg-muted rounded-full opacity-30">
             <BookOpen className="h-16 w-16" />
          </div>
          <div className="text-center">
             <h3 className="text-2xl font-bold text-foreground/50">Path Not Found</h3>
             <p className="text-muted-foreground max-w-xs font-medium">No quizzes exist in this knowledge domain yet. Try exploring another.</p>
          </div>
          <Button variant="outline" onClick={() => setSelectedSubject(null)} className="rounded-full px-8">View All Quizzes</Button>
        </div>
      )}
    </div>
  )
}
