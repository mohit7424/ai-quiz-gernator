import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { analysisService } from '@/services/analysis.service'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { TrendingUp, AlertCircle, Star, Lightbulb } from 'lucide-react'
import type { AnalysisData } from '@/types'

export function AnalysisPage() {
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadAnalysis = async () => {
      try {
        const data = await analysisService.getStudentAnalysis()
        setAnalysis(data)
      } catch (error) {
        if (error instanceof AxiosError && error.code === 'ECONNABORTED') {
          toast.error('Analysis is taking longer than expected. Please try again in a moment.')
        } else {
          toast.error('Failed to load analysis')
        }
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }

    loadAnalysis()
  }, [])

  if (isLoading) {
    return <PageLoader variant="analysis" />
  }

  if (!analysis) {
    return <div className="p-4 text-center">No analysis data available</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Performance Analysis</h1>
        <p className="text-muted-foreground">Detailed insights into your learning progress</p>
      </div>

      {/* Overall Summary */}
      <Card className="bg-linear-to-br from-primary/10 to-accent/10 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Overall Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg leading-relaxed">{analysis.overallSummary}</p>
          {analysis.motivationQuote && (
            <p className="text-sm text-muted-foreground italic mt-4 pl-4 border-l-2 border-primary">
              "{analysis.motivationQuote}"
            </p>
          )}
        </CardContent>
      </Card>

      {/* Strengths */}
      {analysis.strengths.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              Your Strengths
            </CardTitle>
            <CardDescription>Topics you're excelling in</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {analysis.strengths.map((strength: string, idx: number) => (
                <Card key={idx} className="bg-primary/10 dark:bg-primary/20 border-primary/20">
                  <CardContent className="pt-4">
                    <p className="font-medium text-sm text-primary dark:text-primary">{strength}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weaknesses */}
      {analysis.weaknesses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-accent" />
              Areas for Improvement
            </CardTitle>
            <CardDescription>Topics that need more focus</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {analysis.weaknesses.map((weakness: string, idx: number) => (
                <Card key={idx} className="bg-accent/10 dark:bg-accent/20 border-accent/20">
                  <CardContent className="pt-4">
                    <p className="font-medium text-sm text-accent dark:text-accent">{weakness}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {analysis.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-accent" />
              Recommendations
            </CardTitle>
            <CardDescription>Suggested actions to improve your performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analysis.recommendations.map((rec: any, idx: number) => (
                <div key={idx} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-semibold">{rec.topic}</h4>
                    <Badge
                      variant={
                        rec.priority === 'High'
                          ? 'destructive'
                          : rec.priority === 'Medium'
                            ? 'default'
                            : 'secondary'
                      }
                    >
                      {rec.priority}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{rec.action}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diagnose / Prescribe / Verify */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Diagnose</CardTitle>
            <CardDescription>What you currently do not understand</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="font-semibold">Confidence: {analysis.diagnose?.confidence_level || 'medium'}</p>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Misunderstood Concepts</p>
              <ul className="list-disc pl-4">
                {(analysis.diagnose?.misunderstood_concepts || []).length > 0
                  ? analysis.diagnose?.misunderstood_concepts.map((item, idx) => <li key={idx}>{item}</li>)
                  : <li>Not enough diagnostic signals yet.</li>}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Error Patterns</p>
              <ul className="list-disc pl-4">
                {(analysis.diagnose?.error_patterns || []).length > 0
                  ? analysis.diagnose?.error_patterns.map((item, idx) => <li key={idx}>{item}</li>)
                  : <li>No recurring pattern detected yet.</li>}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Next Best Action</CardTitle>
            <CardDescription>What to do now to improve fastest</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Immediate Actions</p>
              <ul className="list-disc pl-4">
                {(analysis.next_best_action?.immediate_actions || []).length > 0
                  ? analysis.next_best_action?.immediate_actions.map((item, idx) => <li key={idx}>{item}</li>)
                  : <li>No action generated yet.</li>}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">24h Plan</p>
              <ul className="list-disc pl-4">
                {(analysis.next_best_action?.study_plan_24h || []).length > 0
                  ? analysis.next_best_action?.study_plan_24h.map((item, idx) => <li key={idx}>{item}</li>)
                  : <li>Plan will appear after more attempts.</li>}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Verify Improvement</CardTitle>
            <CardDescription>Measurable gains and targets</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Baseline Accuracy: <span className="font-semibold">{analysis.measurable_improvement?.baseline_accuracy ?? 0}%</span></p>
            <p>Target Accuracy: <span className="font-semibold">{analysis.measurable_improvement?.target_accuracy ?? 0}%</span></p>
            <p>Expected Gain: <span className="font-semibold">+{analysis.measurable_improvement?.expected_gain_percent ?? 0}%</span></p>
            <p>Window: <span className="font-semibold">{analysis.measurable_improvement?.verification_window_days ?? 7} days</span></p>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Success Criteria</p>
              <ul className="list-disc pl-4">
                {(analysis.measurable_improvement?.success_criteria || []).length > 0
                  ? analysis.measurable_improvement?.success_criteria.map((item, idx) => <li key={idx}>{item}</li>)
                  : <li>No criteria generated yet.</li>}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
