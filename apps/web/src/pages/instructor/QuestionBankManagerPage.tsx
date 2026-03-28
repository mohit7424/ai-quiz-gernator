import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { instructorService } from '@/services/instructor.service'
import { hierarchyService } from '@/services/hierarchy.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageLoader } from '@/components/shared/PageLoader'
import { RichQuestionContent } from '@/components/shared/RichQuestionContent'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BookOpen, ListChecks, Save, Trash2 } from 'lucide-react'
import type { AcademicYear, Branch, Course, HierarchyQuestion, Semester, Subject } from '@/types'

const EMPTY_EDIT = {
  id: '',
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'A' as 'A' | 'B' | 'C' | 'D',
  difficulty: 'easy' as 'easy' | 'medium' | 'hard',
  explanation: '',
  images: '',
}

export function QuestionBankManagerPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [courses, setCourses] = useState<Course[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [years, setYears] = useState<AcademicYear[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])

  const [filterCourseId, setFilterCourseId] = useState('')
  const [filterBranchId, setFilterBranchId] = useState('')
  const [filterYearId, setFilterYearId] = useState('')
  const [filterSemester, setFilterSemester] = useState('')
  const [filterSubjectId, setFilterSubjectId] = useState('')

  const [questions, setQuestions] = useState<HierarchyQuestion[]>([])
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  const [editForm, setEditForm] = useState(EMPTY_EDIT)

  const selectedFilterSummary = useMemo(() => {
    const parts: string[] = []
    if (filterCourseId) parts.push('course')
    if (filterBranchId) parts.push('branch')
    if (filterYearId) parts.push('year')
    if (filterSemester) parts.push('semester')
    if (filterSubjectId) parts.push('subject')
    return parts.length > 0 ? `Filtered by ${parts.join(' + ')}` : 'Showing full accessible hierarchy pool'
  }, [filterCourseId, filterBranchId, filterYearId, filterSemester, filterSubjectId])

  const loadInitial = async () => {
    try {
      setIsLoading(true)
      const loadedCourses = await hierarchyService.getCourses()
      setCourses(loadedCourses)
      const data = await instructorService.getQuestionsByHierarchy()
      setQuestions(data)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load question bank manager data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadInitial()
  }, [])

  useEffect(() => {
    if (!filterCourseId) {
      setBranches([])
      setYears([])
      setSemesters([])
      setSubjects([])
      setFilterBranchId('')
      setFilterYearId('')
      setFilterSemester('')
      setFilterSubjectId('')
      return
    }

    const loadHierarchy = async () => {
      try {
        const [loadedBranches, loadedYears] = await Promise.all([
          hierarchyService.getBranchesByCourse(filterCourseId),
          hierarchyService.getAcademicYears(filterCourseId),
        ])
        setBranches(loadedBranches)
        setYears(loadedYears)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load hierarchy filters')
      }
    }

    void loadHierarchy()
  }, [filterCourseId])

  useEffect(() => {
    if (!filterCourseId || !filterYearId) {
      setSemesters([])
      setFilterSemester('')
      return
    }

    const loadSemesters = async () => {
      try {
        const loadedSemesters = await hierarchyService.getSemesters(filterCourseId, filterYearId)
        setSemesters(loadedSemesters)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load semesters')
      }
    }

    void loadSemesters()
  }, [filterCourseId, filterYearId])

  useEffect(() => {
    if (!filterCourseId || !filterBranchId || !filterSemester) {
      setSubjects([])
      setFilterSubjectId('')
      return
    }

    const loadSubjects = async () => {
      try {
        const loadedSubjects = await hierarchyService.getSubjectsBySemester(filterSemester, filterCourseId, filterBranchId)
        setSubjects(loadedSubjects)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load subjects')
      }
    }

    void loadSubjects()
  }, [filterCourseId, filterBranchId, filterSemester])

  const refreshQuestions = async () => {
    try {
      const data = await instructorService.getQuestionsByHierarchy({
        course_id: filterCourseId || undefined,
        branch_id: filterBranchId || undefined,
        semester: filterSemester ? Number(filterSemester) : undefined,
        subject_id: filterSubjectId || undefined,
      })
      setQuestions(data)
      if (!data.find((item) => item.id === editForm.id)) {
        setEditForm(EMPTY_EDIT)
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to refresh hierarchy questions')
    }
  }

  const openEdit = (question: HierarchyQuestion) => {
    setEditForm({
      id: question.id,
      question_text: question.question_text,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c || '',
      option_d: question.option_d || '',
      correct_option: question.correct_option,
      difficulty: question.difficulty,
      explanation: question.explanation || '',
      images: (Array.isArray(question.images) ? question.images : []).join('\n'),
    })
    setIsEditDialogOpen(true)
  }

  const saveQuestion = async () => {
    if (!editForm.id) {
      toast.error('Choose a question to edit')
      return
    }

    setIsSaving(true)
    try {
      const updated = await instructorService.updateQuestionInQuestionBank(editForm.id, {
        question_text: editForm.question_text,
        option_a: editForm.option_a,
        option_b: editForm.option_b,
        option_c: editForm.option_c || null,
        option_d: editForm.option_d || null,
        correct_option: editForm.correct_option,
        difficulty: editForm.difficulty,
        explanation: editForm.explanation || null,
        images: editForm.images
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0),
      })

      setQuestions((prev) => prev.map((question) => (question.id === updated.id ? updated : question)))
      toast.success('Question updated')
      setIsEditDialogOpen(false)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update question')
    } finally {
      setIsSaving(false)
    }
  }

  const archiveQuestion = async (questionId: string) => {
    setIsSaving(true)
    try {
      await instructorService.archiveQuestionInQuestionBank(questionId)
      setQuestions((prev) => prev.filter((question) => question.id !== questionId))
      if (editForm.id === questionId) {
        setEditForm(EMPTY_EDIT)
      }
      toast.success('Question archived')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to archive question')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <PageLoader variant="form" />
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-card/70 p-6 shadow-sm border-primary/20 bg-linear-to-r from-primary/8 to-transparent">
        <div className="flex items-center gap-3">
          <BookOpen className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Question Bank Manager</h1>
            <p className="text-muted-foreground">Manage hierarchy-based question pool with cascade access and quick editing.</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Filter Question Pool</CardTitle>
            <CardDescription>Select hierarchy filters to view accessible questions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <select value={filterCourseId} onChange={(e) => setFilterCourseId(e.target.value)} className="w-full h-10 rounded-xl border px-3 text-sm">
              <option value="">All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.name}</option>
              ))}
            </select>

            <select value={filterBranchId} onChange={(e) => setFilterBranchId(e.target.value)} disabled={!filterCourseId} className="w-full h-10 rounded-xl border px-3 text-sm">
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>

            <select value={filterYearId} onChange={(e) => { setFilterYearId(e.target.value); setFilterSemester(''); setFilterSubjectId('') }} disabled={!filterCourseId} className="w-full h-10 rounded-xl border px-3 text-sm">
              <option value="">All Years</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>{year.label || `Year ${year.year_number}`}</option>
              ))}
            </select>

            <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} disabled={!filterYearId} className="w-full h-10 rounded-xl border px-3 text-sm">
              <option value="">All Semesters</option>
              {semesters.map((semester) => (
                <option key={semester.id} value={String(semester.semester_number)}>Semester {semester.semester_number}</option>
              ))}
            </select>

            <select value={filterSubjectId} onChange={(e) => setFilterSubjectId(e.target.value)} disabled={subjects.length === 0} className="w-full h-10 rounded-xl border px-3 text-sm">
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>

            <Button className="w-full" onClick={() => void refreshQuestions()}>
              <ListChecks className="mr-2 h-4 w-4" />
              Apply Filter
            </Button>

            <div className="rounded-xl border p-3 bg-muted/20">
              <p className="text-xs text-muted-foreground">{selectedFilterSummary}</p>
              <Badge variant="outline" className="mt-2 text-[10px]">{questions.length} questions loaded</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">Question Management</CardTitle>
            <CardDescription>Pick any question from filtered hierarchy to edit or archive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {questions.length === 0 && <p className="text-xs text-muted-foreground italic">No active questions in selected bank.</p>}
              {questions.map((question, idx) => (
                <div key={question.id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="mb-1 text-xs font-semibold text-muted-foreground">Q{idx + 1}</p>
                      <RichQuestionContent
                        text={question.question_text}
                        images={question.images}
                        compact
                        className="text-sm line-clamp-3"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">{question.difficulty}</Badge>
                      <Button size="sm" variant="outline" onClick={() => openEdit(question)}>Edit</Button>
                      <Button size="icon" variant="outline" className="text-rose-600" onClick={() => void archiveQuestion(question.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Question</DialogTitle>
                  <DialogDescription>Update question content with clearly labeled fields, then save changes.</DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Live Preview</label>
                    <div className="rounded-xl border bg-muted/20 p-3">
                      <RichQuestionContent
                        text={editForm.question_text}
                        images={editForm.images
                          .split('\n')
                          .map((line) => line.trim())
                          .filter((line) => line.length > 0)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Question Text</label>
                    <textarea value={editForm.question_text} onChange={(e) => setEditForm((prev) => ({ ...prev, question_text: e.target.value }))} rows={3} className="w-full rounded-xl border px-3 py-2 text-sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Option A</label>
                      <Input value={editForm.option_a} onChange={(e) => setEditForm((prev) => ({ ...prev, option_a: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Option B</label>
                      <Input value={editForm.option_b} onChange={(e) => setEditForm((prev) => ({ ...prev, option_b: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Option C</label>
                      <Input value={editForm.option_c} onChange={(e) => setEditForm((prev) => ({ ...prev, option_c: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Option D</label>
                      <Input value={editForm.option_d} onChange={(e) => setEditForm((prev) => ({ ...prev, option_d: e.target.value }))} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Correct Option</label>
                      <select value={editForm.correct_option} onChange={(e) => setEditForm((prev) => ({ ...prev, correct_option: e.target.value as 'A' | 'B' | 'C' | 'D' }))} className="h-10 rounded-xl border px-3 text-sm w-full">
                        {['A', 'B', 'C', 'D'].map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Difficulty</label>
                      <select value={editForm.difficulty} onChange={(e) => setEditForm((prev) => ({ ...prev, difficulty: e.target.value as 'easy' | 'medium' | 'hard' }))} className="h-10 rounded-xl border px-3 text-sm w-full">
                        {['easy', 'medium', 'hard'].map((level) => <option key={level} value={level}>{level}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Image URLs (one per line)</label>
                    <textarea value={editForm.images} onChange={(e) => setEditForm((prev) => ({ ...prev, images: e.target.value }))} rows={3} className="w-full rounded-xl border px-3 py-2 text-sm" placeholder="https://example.com/image-1.png" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Explanation (optional)</label>
                    <textarea value={editForm.explanation} onChange={(e) => setEditForm((prev) => ({ ...prev, explanation: e.target.value }))} rows={2} className="w-full rounded-xl border px-3 py-2 text-sm" />
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={() => void saveQuestion()} disabled={!editForm.id || isSaving}>
                      <Save className="mr-2 h-4 w-4" />
                      Save Question
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
