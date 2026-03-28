import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { studentService } from '@/services/student.service'
import { adaptiveService } from '@/services/adaptive.service'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { PageLoader } from '@/components/shared/PageLoader'
import { Brain, Zap } from 'lucide-react'
import type { Subject } from '@/types'

export function AdaptiveQuizPage() {
  const navigate = useNavigate()
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([])
  const [quizSize, setQuizSize] = useState(10)
  const [mode, setMode] = useState<'rule_based' | 'ai_weak_concepts'>('rule_based')
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const data = await studentService.getSubjects()
        setSubjects(data)
        if (data.length > 0 && data[0].id) {
          setSelectedSubjects([data[0].id])
        }
      } catch (error: any) {
        toast.error('Failed to load subjects')
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    loadSubjects()
  }, [])

  const handleToggleSubject = (subjectId: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    )
  }

  const handleGenerate = async () => {
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one subject')
      return
    }

    setIsGenerating(true)
    try {
      const quiz = await adaptiveService.generateQuiz({
        subjectIds: selectedSubjects,
        quizSize,
        mode,
      })
      // Store the quiz data temporarily and navigate
      sessionStorage.setItem('adaptiveQuiz', JSON.stringify(quiz))
      navigate('/adaptive-quiz-view')
      toast.success(mode === 'ai_weak_concepts' ? 'AI personalized quiz generated successfully!' : 'Adaptive quiz generated successfully!')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate quiz')
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  if (isLoading) {
    return <PageLoader variant="form" />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Brain className="h-8 w-8 text-primary" />
          Adaptive Quiz Generator
        </h1>
        <p className="text-muted-foreground">
          Get a personalized quiz based on your current mastery level
        </p>
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-900 dark:text-blue-200">How it works</p>
              <p className="text-sm text-blue-800 dark:text-blue-300 mt-1">
                Our system analyzes your performance history to generate questions that match your skill level, helping you focus on areas that need improvement.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
            <CardDescription>Customize your quiz</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Generation Mode</Label>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('rule_based')}
                  className={`rounded-lg border p-3 text-left text-sm ${mode === 'rule_based' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  disabled={isGenerating}
                >
                  <p className="font-semibold">Rule-Based Adaptive</p>
                  <p className="text-xs text-muted-foreground">Current mode: performance-history weighted difficulty and wrong-question inclusion.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('ai_weak_concepts')}
                  className={`rounded-lg border p-3 text-left text-sm ${mode === 'ai_weak_concepts' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  disabled={isGenerating}
                >
                  <p className="font-semibold">AI Weak-Concept Personalized</p>
                  <p className="text-xs text-muted-foreground">New mode: AI generates questions from your weak topics and recent mistakes.</p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-size">Number of Questions</Label>
              <Input
                id="quiz-size"
                type="number"
                min="5"
                max="50"
                value={quizSize}
                onChange={(e) => setQuizSize(Math.max(5, Math.min(50, parseInt(e.target.value) || 10)))}
                disabled={isGenerating}
              />
              <p className="text-xs text-muted-foreground">Between 5 and 50 questions</p>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isGenerating || selectedSubjects.length === 0}
              size="lg"
              className="w-full"
            >
              {isGenerating ? 'Generating...' : 'Generate Quiz'}
            </Button>
          </CardContent>
        </Card>

        {/* Subject Selection */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Select Subjects</CardTitle>
            <CardDescription>Choose one or more subjects for your adaptive quiz</CardDescription>
          </CardHeader>
          <CardContent>
            {subjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subjects.map((subject) => {
                  const subjectId = subject.id || ''
                  return (
                  <div
                    key={subjectId}
                    onClick={() => handleToggleSubject(subjectId)}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedSubjects.includes(subjectId)
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{subject.name}</p>
                        {subject.code && (
                          <p className="text-sm text-muted-foreground">{subject.code}</p>
                        )}
                      </div>
                      <div
                        className={`h-5 w-5 rounded border-2 flex items-center justify-center ${
                          selectedSubjects.includes(subjectId)
                            ? 'bg-primary border-primary'
                            : 'border-border'
                        }`}
                      >
                        {selectedSubjects.includes(subjectId) && (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>
                )
                })}
              </div>
            ) : (
              <p className="text-muted-foreground">No subjects available</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
