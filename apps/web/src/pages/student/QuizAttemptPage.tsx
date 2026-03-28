import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { quizService } from '@/services/quiz.service'
import { attemptService } from '@/services/attempt.service'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { RichQuestionContent } from '@/components/shared/RichQuestionContent'
import { ChevronLeft, ChevronRight, Send, Clock, CheckCircle, Flag, ShieldAlert, CircleDot } from 'lucide-react'
import type { QuizDetail, AnswerPayload, AttemptResult } from '@/types'
import { getDifficultyColor } from '@/lib/utils'

type OptionLabel = 'A' | 'B' | 'C' | 'D'

type ShufflePlan = {
  question_order?: string[]
  option_order_by_question?: Record<string, OptionLabel[]>
}

const OPTION_KEY_BY_LABEL: Record<OptionLabel, 'option_a' | 'option_b' | 'option_c' | 'option_d'> = {
  A: 'option_a',
  B: 'option_b',
  C: 'option_c',
  D: 'option_d',
}

function applyShufflePlan(quiz: QuizDetail, shufflePlan?: ShufflePlan | null): QuizDetail {
  if (!shufflePlan || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
    return quiz
  }

  const questionMap = new Map(quiz.questions.map((question) => [question.id, question]))
  const orderedIds = Array.isArray(shufflePlan.question_order)
    ? [...shufflePlan.question_order.filter((id) => questionMap.has(id)), ...quiz.questions.map((q) => q.id).filter((id) => !shufflePlan.question_order?.includes(id))]
    : quiz.questions.map((q) => q.id)

  const shuffledQuestions = orderedIds
    .map((questionId) => questionMap.get(questionId))
    .filter((question): question is NonNullable<typeof question> => Boolean(question))
    .map((question) => {
      const optionOrder = shufflePlan.option_order_by_question?.[question.id]
      if (!Array.isArray(optionOrder) || optionOrder.length === 0) {
        return question
      }

      const pickOptionValue = (label?: OptionLabel) => {
        if (!label) return undefined
        return question[OPTION_KEY_BY_LABEL[label]]
      }

      const nextOptionA = pickOptionValue(optionOrder[0]) || question.option_a
      const nextOptionB = pickOptionValue(optionOrder[1]) || question.option_b
      const nextOptionC = pickOptionValue(optionOrder[2])
      const nextOptionD = pickOptionValue(optionOrder[3])

      return {
        ...question,
        option_a: nextOptionA,
        option_b: nextOptionB,
        option_c: nextOptionC,
        option_d: nextOptionD,
      }
    })

  return {
    ...quiz,
    questions: shuffledQuestions,
  }
}

export function QuizAttemptPage() {
  const { quizId } = useParams<{ quizId: string }>()
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState<QuizDetail | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [isExamArmed, setIsExamArmed] = useState(false)
  const [showSubmittedResults, setShowSubmittedResults] = useState(false)
  const [submissionResult, setSubmissionResult] = useState<AttemptResult | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0)
  const [attemptFailedReason, setAttemptFailedReason] = useState<string | null>(null)
  const hasFinalizedRef = useRef(false)
  const hasTimeLimit = remainingSeconds > 0

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        if (!quizId) {
          toast.error('Quiz ID is missing')
          navigate('/quizzes')
          return
        }

        const quizData = await quizService.getQuizById(quizId)
        setQuiz(quizData)
        const configuredLimit = Number(quizData.metadata?.time_limit_minutes ?? 0)
        setRemainingSeconds(configuredLimit > 0 ? Math.max(1, configuredLimit * 60) : 0)
      } catch (error: any) {
        toast.error('Failed to load quiz')
        console.error(error)
        navigate('/quizzes')
      } finally {
        setIsLoading(false)
      }
    }

    loadQuiz()
  }, [quizId, navigate])

  const buildSubmittedAnswers = () => {
    if (!quiz) return []
    return quiz.questions.map((q) => ({
      question_id: q.id,
      selected_option: answers[q.id] ?? null,
    }))
  }

  const finalizeAttempt = async (mode: 'timeout' | 'anti_cheat', reason?: string) => {
    if (hasFinalizedRef.current) return
    if (!attemptId || !quiz) return

    hasFinalizedRef.current = true
    const submittedAnswers: AnswerPayload[] = buildSubmittedAnswers()

    setIsSubmitting(true)
    try {
      const result = await attemptService.submitAttempt(attemptId, submittedAnswers, { mode, reason })
      setSubmissionResult(result)
      setAttemptFailedReason(result.status === 'failed' ? (result.reason || reason || 'Quiz failed due to anti-cheat violation') : null)
      setShowSubmittedResults(true)
      if (result.status === 'failed') {
        toast.error(result.reason || 'Quiz failed due to anti-cheat violation')
      } else if (mode === 'timeout') {
        toast.success('Time is over. Quiz auto-submitted.')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit quiz')
      hasFinalizedRef.current = false
    } finally {
      setIsSubmitting(false)
    }
  }

  const startSecuredAttempt = async () => {
    if (!quizId || !quiz) return

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      toast.error('Fullscreen permission is required for secured exam mode')
      return
    }

    try {
      const attempt = await attemptService.startAttempt(quizId)
      const shufflePlan = (attempt as any)?.metadata?.shuffle_plan as ShufflePlan | undefined
      if (shufflePlan) {
        setQuiz((current) => (current ? applyShufflePlan(current, shufflePlan) : current))
      }
      setAttemptId(attempt.id)
      setIsExamArmed(true)
      toast.success('Secured exam mode started')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to start attempt')
    }
  }

  const submitManually = async () => {
    if (!attemptId || !quiz || hasFinalizedRef.current) return

    hasFinalizedRef.current = true
    const submittedAnswers: AnswerPayload[] = buildSubmittedAnswers()

    setIsSubmitting(true)
    try {
      const result = await attemptService.submitAttempt(attemptId, submittedAnswers, { mode: 'manual' })
      setSubmissionResult(result)
      setAttemptFailedReason(result.status === 'failed' ? (result.reason || 'Quiz failed due to anti-cheat violation') : null)
      setShowSubmittedResults(true)
      if (result.status === 'failed') {
        toast.error(result.reason || 'Quiz failed due to anti-cheat violation')
      } else {
        toast.success('Quiz submitted successfully')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit quiz')
      hasFinalizedRef.current = false
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    if (!attemptId || showSubmittedResults || !isExamArmed || !hasTimeLimit) return

    const timer = setInterval(() => {
      setRemainingSeconds((current) => {
        if (current <= 1) {
          clearInterval(timer)
          void finalizeAttempt('timeout')
          return 0
        }
        return current - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [attemptId, showSubmittedResults, isExamArmed, hasTimeLimit])

  useEffect(() => {
    if (!attemptId || showSubmittedResults || !isExamArmed) return

    const failForFocusViolation = (message: string) => {
      void finalizeAttempt('anti_cheat', message)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        failForFocusViolation('Tab switch or app minimize detected')
      }
    }

    const onWindowBlur = () => {
      failForFocusViolation('Window focus lost during quiz attempt')
    }

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        failForFocusViolation('Fullscreen mode exited during secured exam')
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
  }, [attemptId, showSubmittedResults, isExamArmed])

  useEffect(() => {
    if (!showSubmittedResults) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => null)
    }
  }, [showSubmittedResults])

  const canGoNext = currentQuestionIndex < (quiz?.questions.length ?? 0) - 1
  const canGoPrev = currentQuestionIndex > 0

  if (isLoading) {
    return <PageLoader variant="quiz" />
  }

  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="p-4 text-center">
        <p>Quiz not available</p>
        <Button onClick={() => navigate('/quizzes')} className="mt-4">
          Back to Quizzes
        </Button>
      </div>
    )
  }

  const currentQuestion = quiz.questions[currentQuestionIndex]
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100
  const timerMinutes = String(Math.floor(remainingSeconds / 60)).padStart(2, '0')
  const timerSeconds = String(remainingSeconds % 60).padStart(2, '0')
  const answeredCount = quiz.questions.filter((question) => Boolean(answers[question.id]) && !markedForReview[question.id]).length
  const reviewCount = quiz.questions.filter((question) => Boolean(markedForReview[question.id])).length
  const notAnsweredCount = quiz.questions.length - answeredCount - reviewCount

  const getQuestionStatus = (questionId: string) => {
    if (markedForReview[questionId]) return 'review'
    if (answers[questionId]) return 'answered'
    return 'not_answered'
  }

  const getMarkedQuestionIndexes = () => {
    if (!quiz) return [] as number[]
    return quiz.questions
      .map((question, index) => ({ question, index }))
      .filter(({ question }) => Boolean(markedForReview[question.id]))
      .map(({ index }) => index)
  }

  const goToNextQuestion = () => {
    if (!quiz) return

    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      return
    }

    const markedIndexes = getMarkedQuestionIndexes()
    if (markedIndexes.length === 0) {
      return
    }

    const nextMarked = markedIndexes.find((index) => index > currentQuestionIndex)
    if (typeof nextMarked === 'number') {
      setCurrentQuestionIndex(nextMarked)
      return
    }

    setCurrentQuestionIndex(markedIndexes[0])
  }

  if (showSubmittedResults && submissionResult) {
    const score = submissionResult.score
    const total = submissionResult.total
    const percentage = total > 0 ? (score / total) * 100 : 0
    const mistakes = submissionResult.mistakes ?? []

    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in zoom-in-95 duration-500">
        <Card className="text-center overflow-hidden rounded-[2.5rem] border-none shadow-2xl bg-linear-to-b from-card to-secondary/20">
          <CardHeader className="space-y-6 pt-12">
            <div className="flex justify-center">
              <div className="p-6 bg-green-100 dark:bg-green-950/50 rounded-full shadow-inner">
                <CheckCircle className="h-20 w-20 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="space-y-2">
              <CardTitle className="text-5xl font-black tracking-tight">
                {attemptFailedReason ? 'Attempt Failed' : 'Attempt Submitted'}
              </CardTitle>
              <CardDescription className="text-lg font-medium">
                {attemptFailedReason ? attemptFailedReason : 'Your quiz has been evaluated'}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-10 pb-16 px-12">
            <div className="relative inline-block">
               <svg className="h-48 w-48 transform -rotate-90">
                  <circle cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-muted/30" />
                  <circle
                    cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent"
                    strokeDasharray={502.4}
                    strokeDashoffset={502.4 - (502.4 * percentage) / 100}
                    className="text-primary transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                  />
               </svg>
               <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-black">{Math.round(percentage)}%</span>
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Accuracy</span>
               </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-emerald-50 dark:bg-emerald-950/20 p-6 rounded-3xl border border-emerald-100 dark:border-emerald-900/30">
                <p className="text-3xl font-black text-emerald-600">{answeredCount}</p>
                <p className="text-xs uppercase font-bold tracking-widest text-emerald-600/70">Attempted</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/20 p-6 rounded-3xl border border-amber-100 dark:border-amber-900/30">
                <p className="text-3xl font-black text-amber-600">{reviewCount}</p>
                <p className="text-xs uppercase font-bold tracking-widest text-amber-600/70">Marked For Review</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/20 p-6 rounded-3xl border border-slate-100 dark:border-slate-900/30">
                <p className="text-3xl font-black text-slate-600">{notAnsweredCount}</p>
                <p className="text-xs uppercase font-bold tracking-widest text-slate-600/70">Not Attempted</p>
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

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button className="flex-1 h-14 rounded-2xl text-lg font-bold shadow-lg" onClick={() => navigate('/quizzes')}>
                More Quizzes
              </Button>
              <Button variant="outline" className="flex-1 h-14 rounded-2xl text-lg font-bold shadow-sm" onClick={() => navigate('/')}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!isExamArmed || !attemptId) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="border border-primary/20 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <ShieldAlert className="h-6 w-6 text-primary" />
              Secure CBT Mode
            </CardTitle>
            <CardDescription>
              This attempt runs in desktop-focused secured mode. Fullscreen is mandatory and focus loss will auto-fail the attempt.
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
                <p className="text-2xl font-black">{hasTimeLimit ? `${Math.ceil(remainingSeconds / 60)} min` : 'No Limit'}</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs uppercase text-muted-foreground">Device</p>
                <p className="text-2xl font-black">Desktop</p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              Do not switch tabs, leave fullscreen, or move away from this window during the exam.
            </div>

            <Button className="h-12 w-full text-base font-bold" onClick={startSecuredAttempt}>
              Start Secure Attempt
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex items-center justify-between rounded-2xl border bg-card p-4">
        <div className="flex items-center gap-3">
          <Badge className="rounded-full bg-blue-100 text-blue-800 hover:bg-blue-100">
            <ShieldAlert className="mr-1 h-3 w-3" /> Secured
          </Badge>
          <p className="text-sm text-muted-foreground">Do not switch tab or exit fullscreen.</p>
        </div>
        <div className="flex items-center gap-4">
          {hasTimeLimit ? (
            <div className="rounded-full bg-rose-100 px-4 py-1.5 font-mono font-bold text-rose-700">
              <Clock className="mr-2 inline h-4 w-4" /> {timerMinutes}:{timerSeconds}
            </div>
          ) : (
            <Badge variant="secondary" className="rounded-full px-3">Manual Submit</Badge>
          )}
          <Badge variant="outline" className="rounded-full px-3">Q {currentQuestionIndex + 1}/{quiz.questions.length}</Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.8fr_1fr]">
        <Card className="border shadow-sm">
          <div className="h-1.5 w-full bg-muted">
            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <CardHeader className="space-y-4 pb-2">
            <div className="flex items-center justify-between">
              <Badge className={getDifficultyColor(currentQuestion.difficulty)} variant="outline">
                {currentQuestion.difficulty || 'mixed'}
              </Badge>
              <span className="text-sm font-semibold text-muted-foreground">{Math.round(progress)}% complete</span>
            </div>
            <RichQuestionContent text={currentQuestion.question_text} images={currentQuestion.images} />
          </CardHeader>

          <CardContent className="space-y-3">
            {[
              { id: 'A', key: 'option_a' as const },
              { id: 'B', key: 'option_b' as const },
              { id: 'C', key: 'option_c' as const },
              { id: 'D', key: 'option_d' as const },
            ].map((opt) => {
              const text = currentQuestion[opt.key]
              if (!text) return null

              const isSelected = answers[currentQuestion.id] === opt.id

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.id }))
                    setMarkedForReview((prev) => {
                      if (!prev[currentQuestion.id]) return prev
                      const updated = { ...prev }
                      delete updated[currentQuestion.id]
                      return updated
                    })
                  }}
                  className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all ${isSelected
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-muted hover:border-primary/30 hover:bg-muted/30'}`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {opt.id}
                  </span>
                  <div className="flex-1 text-base font-medium">
                    <RichQuestionContent text={text} compact showImages={false} />
                  </div>
                  {isSelected ? <CircleDot className="h-5 w-5 text-primary" /> : null}
                </button>
              )
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setAnswers((prev) => {
                      const updated = { ...prev }
                      delete updated[currentQuestion.id]
                      return updated
                    })
                    setMarkedForReview((prev) => {
                      if (!prev[currentQuestion.id]) return prev
                      const updated = { ...prev }
                      delete updated[currentQuestion.id]
                      return updated
                    })
                  }}
                >
                  Clear Response
                </Button>
                <Button
                  variant={markedForReview[currentQuestion.id] ? 'default' : 'outline'}
                  onClick={() => setMarkedForReview((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }))}
                >
                  <Flag className="mr-2 h-4 w-4" />
                  {markedForReview[currentQuestion.id] ? 'Marked For Review' : 'Mark For Review'}
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                  disabled={!canGoPrev || isSubmitting}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                </Button>
                <Button
                  onClick={goToNextQuestion}
                  disabled={isSubmitting}
                >
                  {canGoNext ? 'Next' : 'Next Review'} <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">
              {isSubmitting
                ? 'Submitting attempt...'
                : hasTimeLimit
                  ? 'Manual submit is disabled. Attempt auto-submits when timer ends.'
                  : 'No timer for this quiz. Submit manually when you are ready.'}
              <Send className="ml-2 inline h-3.5 w-3.5" />
            </div>

            {!hasTimeLimit ? (
              <Button className="h-12 w-full text-base font-bold" onClick={submitManually} disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Secure Attempt'}
              </Button>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Question Tracker</CardTitle>
            <CardDescription>TCS CBT style navigator</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
              <div className="rounded-lg bg-emerald-100 px-2 py-2 text-emerald-800">
                <p>Answered</p>
                <p className="text-lg font-black">{answeredCount}</p>
              </div>
              <div className="rounded-lg bg-slate-100 px-2 py-2 text-slate-700">
                <p>Not Answered</p>
                <p className="text-lg font-black">{notAnsweredCount}</p>
              </div>
              <div className="rounded-lg bg-amber-100 px-2 py-2 text-amber-800">
                <p>Review</p>
                <p className="text-lg font-black">{reviewCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {quiz.questions.map((question, index) => {
                const status = getQuestionStatus(question.id)
                const isCurrent = index === currentQuestionIndex
                const statusClass = status === 'answered'
                  ? 'bg-emerald-500 text-white border-emerald-600'
                  : status === 'review'
                    ? 'bg-amber-500 text-white border-amber-600'
                    : 'bg-slate-100 text-slate-700 border-slate-300'

                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => setCurrentQuestionIndex(index)}
                    className={`h-10 rounded-md border text-sm font-bold ${statusClass} ${isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                  >
                    {index + 1}
                  </button>
                )
              })}
            </div>

            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
              Green: answered | Gray: not answered | Orange: marked for review
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
