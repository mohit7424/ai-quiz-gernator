import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users2, Layers } from 'lucide-react'
import { instructorService } from '@/services/instructor.service'
import type { InstructorQuestionUploadStat } from '@/types'
import { AxiosError } from 'axios'

export function AdminDashboard() {
  const navigate = useNavigate()
  const [uploadStats, setUploadStats] = useState<InstructorQuestionUploadStat[]>([])
  const [statsLoading, setStatsLoading] = useState(false)
  const [statsError, setStatsError] = useState<string | null>(null)

  useEffect(() => {
    const loadStats = async () => {
      try {
        setStatsLoading(true)
        setStatsError(null)
        const data = await instructorService.getInstructorQuestionUploads()
        setUploadStats(data)
      } catch (error) {
        const axiosError = error as AxiosError
        const status = axiosError.response?.status

        if (status === 404) {
          const instructors = await instructorService.getInstructors()
          setUploadStats(
            instructors.map((instructor: any) => ({
              instructorId: instructor.id,
              name: instructor.name || null,
              email: instructor.email,
              totalQuestions: 0,
            }))
          )
          setStatsError('Upload stats API is not available on the running backend. Restart server to enable real counts.')
        } else {
          console.error(error)
          setStatsError('Failed to load question upload stats.')
        }
      } finally {
        setStatsLoading(false)
      }
    }

    loadStats()
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-linear-to-r from-secondary via-card to-secondary/40 p-6 shadow-sm">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage system infrastructure, instructors, and educational hierarchy.</p>
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Management Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
          <Card 
            className="cursor-pointer hover:shadow-lg hover:border-primary transition-all p-4"
            onClick={() => navigate('/admin/hierarchy')}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-6 w-6 text-blue-600" />
                Manage Hierarchy
              </CardTitle>
              <CardDescription className="text-base">
                Configure courses, branches, academic years, semesters, and subjects.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card 
            className="cursor-pointer hover:shadow-lg hover:border-primary transition-all p-4"
            onClick={() => navigate('/admin/instructors')}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users2 className="h-6 w-6 text-green-600" />
                Manage Instructors
              </CardTitle>
              <CardDescription className="text-base">
                Create and manage instructor accounts and permissions.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Questions Uploaded By Instructor</h2>
        <Card className="p-4">
          {statsLoading ? (
            <p className="text-sm text-muted-foreground">Loading upload stats...</p>
          ) : statsError ? (
            <p className="text-sm text-red-600">{statsError}</p>
          ) : uploadStats.length === 0 ? (
            <p className="text-sm text-muted-foreground">No instructors found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="p-3 text-left text-sm font-medium">Instructor</th>
                    <th className="p-3 text-left text-sm font-medium">Email</th>
                    <th className="p-3 text-right text-sm font-medium">Questions Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadStats.map((item) => (
                    <tr key={item.instructorId} className="border-b last:border-b-0">
                      <td className="p-3 text-sm">{item.name || 'Unnamed Instructor'}</td>
                      <td className="p-3 text-sm text-muted-foreground">{item.email}</td>
                      <td className="p-3 text-sm text-right font-semibold">{item.totalQuestions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

    </div>
  )
}
