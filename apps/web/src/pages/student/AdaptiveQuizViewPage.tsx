import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { RichQuestionContent } from '@/components/shared/RichQuestionContent'
import { ChevronLeft, ChevronRight, Send, CheckCircle, ShieldAlert, CircleDot } from 'lucide-react'
import type { QuizDetail, AnswerPayload, AttemptResult, AttemptMistake } from '@/types'

export function AdaptiveQuizViewPage() {
  const navigate = useNavigate()
  const [quiz, setQuiz] = useState<QuizDetail | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSubmittedResults, setShowSubmittedResults] = useState(false)
  const [submissionResult, setSubmissionResult] = useState<AttemptResult | null>(null)
  const [isExamArmed, setIsExamArmed] = useState(false)
  const [attemptFailedReason, setAttemptFailedReason] = useState<string | null>(null)
  const hasFinalizedRef = useRef(false)

  useEffect(() => {
    const adaptiveQuizData = sessionStorage.getItem('adaptiveQuiz')
    if (!adaptiveQuizData) {
      toast.error('No adaptive quiz found')
      navigate('/adaptive')
      return
    }

    try {
      const parsed = JSON.parse(adaptiveQuizData)
      setQuiz(parsed)
    } catch (e) {
      toast.error('Failed to load quiz data')
      navigate('/adaptive')
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  const handleSubmit = async (forcedFailReason?: string) => {
    if (!quiz || hasFinalizedRef.current) return
    hasFinalizedRef.current = true

    const submittedAnswers: AnswerPayload[] = quiz.questions.map((q) => ({
      question_id: q.id,
      selected_option: answers[q.id] ?? null,
    }))

    setIsSubmitting(true)
    try {
      const questionMap = new Map(quiz.questions.map((q) => [q.id, q]))
      let score = 0
      const mistakes: AttemptMistake[] = []
      for (const answer of submittedAnswers) {
        const question = questionMap.get(answer.question_id)
        if (question && answer.selected_option === (question as any).correct_option) {
          score += 1
        } else if (question) {
          const selectedOption = answer.selected_option as 'A' | 'B' | 'C' | 'D' | null
          const selectedAnswerText = selectedOption
            ? (question as any)[`option_${selectedOption.toLowerCase()}`] || null
            : null
          const correctOption = (question as any).correct_option as 'A' | 'B' | 'C' | 'D'
          const correctAnswerText = (question as any)[`option_${correctOption.toLowerCase()}`] || null

          mistakes.push({
            question_id: question.id,
            question_text: question.question_text,
            selected_option: selectedOption,
            selected_answer_text: selectedAnswerText,
            correct_option: correctOption,
            correct_answer_text: correctAnswerText,
            explanation: question.explanation || null,
          })
        }
      }

      const resolvedFailReason = forcedFailReason || attemptFailedReason
      setSubmissionResult({
        score: resolvedFailReason ? 0 : score,
        total: quiz.questions.length,
        status: resolvedFailReason ? 'failed' : 'submitted',
        mistakes: resolvedFailReason ? [] : mistakes,
      })
      setShowSubmittedResults(true)
      sessionStorage.removeItem('adaptiveQuiz')
      if (resolvedFailReason) {
        toast.error(resolvedFailReason)
      } else {
        toast.success('Adaptive quiz submitted!')
      }
    } catch (error: any) {
      toast.error('Failed to submit results')
      hasFinalizedRef.current = false
    } finally {
      setIsSubmitting(false)
    }
  }

  const finalizeForAntiCheat = async (reason: string) => {
    if (showSubmittedResults || hasFinalizedRef.current) return
    setAttemptFailedReason(reason)
    await handleSubmit(reason)
  }

  const startSecuredAttempt = async () => {
    if (!quiz) return
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      }
      setIsExamArmed(true)
      toast.success('Secure adaptive mode started')
    } catch {
      toast.error('Fullscreen permission is required for secure adaptive mode')
    }
  }

  useEffect(() => {
    if (!isExamArmed || showSubmittedResults) return

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void finalizeForAntiCheat('Tab switch or app minimize detected')
      }
    }

    const onWindowBlur = () => {
      void finalizeForAntiCheat('Window focus lost during secure adaptive quiz')
    }

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        void finalizeForAntiCheat('Fullscreen mode exited during secure adaptive quiz')
      }
    }

    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const blockedCombo = event.ctrlKey && (key === 'c' || key === 'v' || key === 'x' || key === 'a')
      if (event.key === 'F12' || blockedCombo) {
        event.preventDefault()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isExamArmed, showSubmittedResults])

  useEffect(() => {
    if (!showSubmittedResults) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null)
    }
  }, [showSubmittedResults])

  const canGoNext = currentQuestionIndex < (quiz?.questions.length ?? 0) - 1
  const canGoPrev = currentQuestionIndex > 0

  if (isLoading) return <PageLoader variant="quiz" />
  if (!quiz) return null

  const currentQuestion = quiz.questions[currentQuestionIndex]
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100

  if (!isExamArmed) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="border border-primary/20 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <ShieldAlert className="h-6 w-6 text-primary" />
              Secure Adaptive Mode
            </CardTitle>
            <CardDescription>
              User-generated adaptive quizzes also run in secure mode. This mode has no timer and supports manual submit.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs uppercase text-muted-foreground">Questions</p>
                <p className="text-2xl font-black">{quiz.questions.length}</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs uppercase text-muted-foreground">Time Limit</p>
                <p className="text-2xl font-black">No Limit</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs uppercase text-muted-foreground">Submit</p>
                <p className="text-2xl font-black">Manual</p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              Do not switch tabs, leave fullscreen, or move away from this window during the quiz.
            </div>

            <Button className="h-12 w-full text-base font-bold" onClick={startSecuredAttempt}>
              Start Secure Attempt
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (showSubmittedResults && submissionResult) {
    const mistakes = submissionResult.mistakes ?? []

    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500">
        <Card className="text-center overflow-hidden rounded-[2.5rem] border-none shadow-2xl bg-linear-to-b from-card to-secondary/20">
          <CardHeader className="space-y-6 pt-12">
            <div className="flex justify-center">
              <CheckCircle className="h-20 w-20 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-5xl font-black tracking-tight">Level Up! ⚡</CardTitle>
            <CardDescription className="text-lg font-medium">
              {attemptFailedReason ? attemptFailedReason : 'Adaptive Session Complete'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-12 space-y-8">
             <div className="grid grid-cols-2 gap-6">
                <div className="p-8 bg-primary/5 rounded-3xl border">
                   <p className="text-4xl font-black text-primary">{submissionResult.score}</p>
                   <p className="text-xs uppercase font-bold tracking-widest opacity-60">Correct</p>
                </div>
                <div className="p-8 bg-muted/40 rounded-3xl border">
                   <p className="text-4xl font-black text-muted-foreground">{submissionResult.total}</p>
                   <p className="text-xs uppercase font-bold tracking-widest opacity-60">Total Questions</p>
                </div>
             </div>

             {!attemptFailedReason ? (
               <div className="rounded-3xl border border-primary/10 bg-background/70 p-5 text-left space-y-4">
                 <div className="flex items-center justify-between gap-3">
                   <h3 className="text-xl font-extrabold tracking-tight">Answer Key And Explanations</h3>
                   <Badge variant="outline" className="rounded-full">{mistakes.length} Mistakes</Badge>
                 </div>

                 {mistakes.length === 0 ? (
                   <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                     Perfect run. No wrong answers to review.
                   </div>
                 ) : (
                   <div className="space-y-3">
                     {mistakes.map((mistake, index) => (
                       <div key={mistake.question_id} className="rounded-2xl border border-muted p-4 space-y-3">
                         <p className="text-sm font-semibold text-muted-foreground">Question {index + 1}</p>
                         <RichQuestionContent text={mistake.question_text} compact showImages={false} />
                         <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                           <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                             <p className="text-xs font-bold uppercase tracking-widest text-rose-700/80">Your Answer</p>
                             <p className="text-sm font-semibold text-rose-800">
                               {mistake.selected_option ? `${mistake.selected_option}. ${mistake.selected_answer_text || ''}` : 'Not Answered'}
                             </p>
                           </div>
                           <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                             <p className="text-xs font-bold uppercase tracking-widest text-emerald-700/80">Correct Answer</p>
                             <p className="text-sm font-semibold text-emerald-800">
                               {mistake.correct_option}. {mistake.correct_answer_text || ''}
                             </p>
                           </div>
                         </div>
                         <div className="rounded-xl border bg-muted/30 px-3 py-2">
                           <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Explanation</p>
                           <p className="text-sm font-medium">
                             {mistake.explanation || 'No explanation was provided for this question.'}
                           </p>
                         </div>
                       </div>
                     ))}
                   </div>
                 )}
               </div>
             ) : null}

             <Button size="lg" className="w-full h-14 rounded-2xl text-lg font-black" onClick={() => navigate('/')}>
                Take Me Home
             </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between bg-card p-4 rounded-2xl shadow-sm border border-primary/5">
        <Button variant="ghost" size="sm" onClick={() => navigate('/adaptive')} className="rounded-xl" disabled={isSubmitting}>
          <ChevronLeft className="h-4 w-4 mr-1" />
          Exit
        </Button>
        <div className="flex items-center gap-1">
           {quiz.questions.map((_, i) => (
              <div key={i} className={`h-1.5 w-6 rounded-full transition-all ${i === currentQuestionIndex ? 'bg-primary w-10' : 'bg-muted'}`} />
           ))}
        </div>
        <Badge variant="outline" className="rounded-full px-4 border-primary/20 bg-primary/5 text-primary italic">
           {quiz.metadata?.mode === 'ai_weak_concepts' ? 'AI Weak-Concept Engine' : 'Adaptive Engine'}
        </Badge>
      </div>

      {quiz.metadata?.mode === 'ai_weak_concepts' && (quiz.metadata?.weak_topics?.length || 0) > 0 ? (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
          <p className="font-semibold">Focus Topics</p>
          <p className="text-muted-foreground">{quiz.metadata.weak_topics?.slice(0, 6).join(', ')}</p>
        </div>
      ) : null}

      <Card className="rounded-[2.5rem] shadow-xl border-none overflow-hidden bg-card">
         <div className="h-2 bg-muted w-full">
            <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
         </div>
        <CardHeader className="p-8 pb-4">
          <RichQuestionContent text={currentQuestion.question_text} images={currentQuestion.images} />
        </CardHeader>
        <CardContent className="p-8 pt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4">
            {[
              { id: 'A', key: 'option_a' as const },
              { id: 'B', key: 'option_b' as const },
              { id: 'C', key: 'option_c' as const },
              { id: 'D', key: 'option_d' as const },
            ].map((opt) => {
              const text = currentQuestion[opt.key]
              const isSelected = answers[currentQuestion.id] === opt.id
              if (!text) return null

              return (
                <div
                   key={opt.id}
                   onClick={() => setAnswers({ ...answers, [currentQuestion.id]: opt.id })}
                   className={`flex items-center gap-4 p-5 rounded-3xl cursor-pointer transition-all border-2 ${
                     isSelected ? 'border-primary bg-primary/5' : 'border-muted'
                   }`}
                >
                  <div className={`h-10 w-10 rounded-2xl flex items-center justify-center font-black ${isSelected ? 'bg-primary text-white' : 'bg-muted'}`}>
                    {opt.id}
                  </div>
                  <div className="flex-1 font-medium">
                    <RichQuestionContent text={text} compact showImages={false} />
                  </div>
                  {isSelected ? <CircleDot className="h-5 w-5 text-primary" /> : null}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between pt-4">
        <Button
          variant="outline"
          size="lg"
          className="h-16 px-8 rounded-3xl"
          onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
          disabled={!canGoPrev}
        >
          <ChevronLeft className="h-5 w-5 mr-2" />
          Prev
        </Button>

        {canGoNext ? (
          <Button
            size="lg"
            className="h-16 px-10 rounded-3xl"
            onClick={() => setCurrentQuestionIndex(Math.min(quiz.questions.length - 1, currentQuestionIndex + 1))}
          >
            Next
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={() => {
              void handleSubmit()
            }}
            disabled={isSubmitting}
            className="h-16 px-10 rounded-3xl bg-green-600 hover:bg-green-700 font-bold"
          >
            {isSubmitting ? 'Analyzing...' : 'Finish Session'}
            <Send className="h-5 w-5 ml-2" />
          </Button>
        )}
      </div>
    </div>
  )
}
