import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { instructorService } from '@/services/instructor.service'
import { hierarchyService } from '@/services/hierarchy.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageLoader } from '@/components/shared/PageLoader'
import { Search, Plus, Layers, BookOpen, Clock, Trophy } from 'lucide-react'
import type { AcademicYear, Branch, Course, Semester, Subject } from '@/types'

export function CategoriesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [timeLimit, setTimeLimit] = useState(60)
  const [totalMarks, setTotalMarks] = useState(100)
  
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([])

  // Merged quiz assignment scope
  const [mergeAssignCourseId, setMergeAssignCourseId] = useState('')
  const [mergeAssignYearId, setMergeAssignYearId] = useState('')
  const [mergeAssignBranchId, setMergeAssignBranchId] = useState('')
  const [mergeAssignSemester, setMergeAssignSemester] = useState('')
  const [mergeAssignYears, setMergeAssignYears] = useState<AcademicYear[]>([])
  const [mergeAssignBranches, setMergeAssignBranches] = useState<Branch[]>([])
  const [mergeAssignSemesters, setMergeAssignSemesters] = useState<Semester[]>([])

  // Single quiz from hierarchy pool
  const [singleTitle, setSingleTitle] = useState('')
  const [singleQuestionCount, setSingleQuestionCount] = useState(20)
  const [singleTimeLimit, setSingleTimeLimit] = useState(30)
  const [singleTotalMarks, setSingleTotalMarks] = useState(100)
  const [singleAiInstructions, setSingleAiInstructions] = useState('')
  const [courses, setCourses] = useState<Course[]>([])
  const [assignYears, setAssignYears] = useState<AcademicYear[]>([])
  const [assignBranches, setAssignBranches] = useState<Branch[]>([])
  const [assignSemesters, setAssignSemesters] = useState<Semester[]>([])
  const [sourceYears, setSourceYears] = useState<AcademicYear[]>([])
  const [sourceBranches, setSourceBranches] = useState<Branch[]>([])
  const [sourceSemesters, setSourceSemesters] = useState<Semester[]>([])
  const [sourceSubjects, setSourceSubjects] = useState<Subject[]>([])
  const [assignCourseId, setAssignCourseId] = useState('')
  const [assignYearId, setAssignYearId] = useState('')
  const [assignBranchId, setAssignBranchId] = useState('')
  const [assignSemester, setAssignSemester] = useState('')
  const [sourceCourseId, setSourceCourseId] = useState('')
  const [sourceYearId, setSourceYearId] = useState('')
  const [sourceBranchId, setSourceBranchId] = useState('')
  const [sourceSemester, setSourceSemester] = useState('')
  const [sourceSubjectId, setSourceSubjectId] = useState('')
  const [sourceQuestionCount, setSourceQuestionCount] = useState<number | null>(null)

  const filteredSubjects = useMemo(() => {
    if (!searchQuery.trim()) return subjects
    const lowerQuery = searchQuery.toLowerCase()
    return subjects.filter(s => 
      s.name.toLowerCase().includes(lowerQuery) || 
      s.code?.toLowerCase().includes(lowerQuery)
    )
  }, [subjects, searchQuery])

  const selectedSubjectCount = selectedSubjectIds.length

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [allSubjects, allCourses] = await Promise.all([
        instructorService.getListAllSubjects(),
        hierarchyService.getCourses(),
      ])
      setSubjects(allSubjects)
      setCourses(allCourses)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load subjects')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  useEffect(() => {
    if (!mergeAssignCourseId) {
      setMergeAssignYears([])
      setMergeAssignBranches([])
      setMergeAssignSemesters([])
      setMergeAssignYearId('')
      setMergeAssignBranchId('')
      setMergeAssignSemester('')
      return
    }

    const loadMergeAssignmentHierarchy = async () => {
      try {
        const [loadedBranches, loadedYears] = await Promise.all([
          hierarchyService.getBranchesByCourse(mergeAssignCourseId),
          hierarchyService.getAcademicYears(mergeAssignCourseId),
        ])
        setMergeAssignBranches(loadedBranches)
        setMergeAssignYears(loadedYears)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load merge assignment hierarchy')
      }
    }

    void loadMergeAssignmentHierarchy()
  }, [mergeAssignCourseId])

  useEffect(() => {
    if (!mergeAssignCourseId || !mergeAssignYearId) {
      setMergeAssignSemesters([])
      setMergeAssignSemester('')
      return
    }

    const loadMergeSemesters = async () => {
      try {
        const loadedSemesters = await hierarchyService.getSemesters(mergeAssignCourseId, mergeAssignYearId)
        setMergeAssignSemesters(loadedSemesters)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load merge assignment semesters')
      }
    }

    void loadMergeSemesters()
  }, [mergeAssignCourseId, mergeAssignYearId])

  useEffect(() => {
    if (!assignCourseId) {
      setAssignYears([])
      setAssignBranches([])
      setAssignSemesters([])
      setAssignYearId('')
      setAssignBranchId('')
      setAssignSemester('')
      return
    }

    const loadHierarchy = async () => {
      try {
        const [loadedBranches, loadedYears] = await Promise.all([
          hierarchyService.getBranchesByCourse(assignCourseId),
          hierarchyService.getAcademicYears(assignCourseId),
        ])
        setAssignBranches(loadedBranches)
        setAssignYears(loadedYears)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load assignment hierarchy')
      }
    }

    void loadHierarchy()
  }, [assignCourseId])

  useEffect(() => {
    if (!assignCourseId || !assignYearId) {
      setAssignSemesters([])
      setAssignSemester('')
      return
    }

    const loadAssignSemesters = async () => {
      try {
        const loadedSemesters = await hierarchyService.getSemesters(assignCourseId, assignYearId)
        setAssignSemesters(loadedSemesters)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load assignment semesters')
      }
    }

    void loadAssignSemesters()
  }, [assignCourseId, assignYearId])

  useEffect(() => {
    if (!sourceCourseId) {
      setSourceYears([])
      setSourceBranches([])
      setSourceSemesters([])
      setSourceSubjects([])
      setSourceYearId('')
      setSourceBranchId('')
      setSourceSemester('')
      setSourceSubjectId('')
      setSourceQuestionCount(null)
      return
    }

    const loadSourceHierarchy = async () => {
      try {
        const [loadedBranches, loadedYears] = await Promise.all([
          hierarchyService.getBranchesByCourse(sourceCourseId),
          hierarchyService.getAcademicYears(sourceCourseId),
        ])
        setSourceBranches(loadedBranches)
        setSourceYears(loadedYears)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load source hierarchy')
      }
    }

    void loadSourceHierarchy()
  }, [sourceCourseId])

  useEffect(() => {
    if (!sourceCourseId || !sourceYearId) {
      setSourceSemesters([])
      setSourceSemester('')
      return
    }

    const loadSourceSemesters = async () => {
      try {
        const loadedSemesters = await hierarchyService.getSemesters(sourceCourseId, sourceYearId)
        setSourceSemesters(loadedSemesters)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load source semesters')
      }
    }

    void loadSourceSemesters()
  }, [sourceCourseId, sourceYearId])

  useEffect(() => {
    if (!sourceCourseId || !sourceBranchId || !sourceSemester) {
      setSourceSubjects([])
      setSourceSubjectId('')
      return
    }

    const loadSourceSubjects = async () => {
      try {
        const data = await hierarchyService.getSubjectsBySemester(sourceSemester, sourceCourseId, sourceBranchId)
        setSourceSubjects(data)
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to load source subjects')
      }
    }

    void loadSourceSubjects()
  }, [sourceCourseId, sourceBranchId, sourceSemester])

  const refreshSourceCount = async () => {
    if (!sourceCourseId) {
      setSourceQuestionCount(null)
      return
    }

    try {
      const pool = await instructorService.getQuestionsByHierarchy({
        course_id: sourceCourseId,
        branch_id: sourceBranchId || undefined,
        semester: sourceSemester ? Number(sourceSemester) : undefined,
        subject_id: sourceSubjectId || undefined,
      })
      setSourceQuestionCount(pool.length)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch source pool size')
    }
  }

  const toggleSubject = (subjectId: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    )
  }

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setSelectedSubjectIds([])
    setSearchQuery('')
    setTimeLimit(60)
    setTotalMarks(100)
    setMergeAssignCourseId('')
    setMergeAssignYearId('')
    setMergeAssignBranchId('')
    setMergeAssignSemester('')
  }

  const handleCreateMergeQuiz = async () => {
    if (!title.trim()) {
      toast.error('Quiz title is required')
      return
    }
    if (selectedSubjectIds.length === 0) {
      toast.error('Please select at least one subject to include content from')
      return
    }

    if (!mergeAssignCourseId) {
      toast.error('Please select assignment course for merged quiz')
      return
    }

    if (timeLimit < 1 || totalMarks < 1) {
      toast.error('Time limit and total marks must be greater than 0')
      return
    }

    if (!mergeAssignBranchId && mergeAssignSemester) {
      toast.error('Select assignment branch before assignment semester')
      return
    }

    setIsSaving(true)
    try {
      await instructorService.createMergeQuiz({
        title: title.trim(),
        description: description.trim() || undefined,
        subject_ids: selectedSubjectIds,
        time_limit: timeLimit,
        total_marks: totalMarks,
        assignment_course_id: mergeAssignCourseId,
        assignment_year_id: mergeAssignYearId || undefined,
        assignment_branch_id: mergeAssignBranchId || undefined,
        assignment_semester: mergeAssignSemester ? Number(mergeAssignSemester) : undefined,
      })
      toast.success('Quiz created from merged subjects successfully')
      resetForm()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create merged quiz')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateSingleQuiz = async () => {
    if (!sourceCourseId) {
      toast.error('Please select source course')
      return
    }

    if (!singleTitle.trim()) {
      toast.error('Quiz title is required')
      return
    }

    if (!assignCourseId) {
      toast.error('Please select assignment course')
      return
    }

    if (singleQuestionCount < 1 || singleTimeLimit < 1 || singleTotalMarks < 1) {
      toast.error('Question count, time limit, and total marks must be greater than 0')
      return
    }

    if (!assignBranchId && assignSemester) {
      toast.error('Select branch before semester')
      return
    }

    setIsSaving(true)
    try {
      await instructorService.createQuizFromHierarchy({
        title: singleTitle.trim(),
        question_count: singleQuestionCount,
        time_limit_minutes: singleTimeLimit,
        total_marks: singleTotalMarks,
        assignment_course_id: assignCourseId,
        assignment_branch_id: assignBranchId || undefined,
        assignment_semester: assignSemester ? Number(assignSemester) : undefined,
        source_course_id: sourceCourseId,
        source_branch_id: sourceBranchId || undefined,
        source_semester: sourceSemester ? Number(sourceSemester) : undefined,
        source_subject_id: sourceSubjectId || undefined,
      })

      const scopeLabel = !assignBranchId
        ? 'Assigned to all branches and all semesters in selected course'
        : !assignSemester
          ? 'Assigned to all semesters in selected branch'
          : `Assigned to branch + semester ${assignSemester}`

      toast.success(`Single quiz created. ${scopeLabel}`)
      setSingleTitle('')
      setSourceQuestionCount(null)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create single quiz')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateSingleQuizFromAi = async () => {
    if (!sourceSubjectId) {
      toast.error('Please select source subject for AI generation')
      return
    }

    if (!singleTitle.trim()) {
      toast.error('Quiz title is required')
      return
    }

    if (!assignCourseId) {
      toast.error('Please select assignment course')
      return
    }

    if (singleQuestionCount < 1 || singleTimeLimit < 1 || singleTotalMarks < 1) {
      toast.error('Question count, time limit, and total marks must be greater than 0')
      return
    }

    if (!assignBranchId && assignSemester) {
      toast.error('Select branch before semester')
      return
    }

    setIsSaving(true)
    try {
      await instructorService.createQuizFromAi({
        subject_id: sourceSubjectId,
        title: singleTitle.trim(),
        question_count: singleQuestionCount,
        time_limit_minutes: singleTimeLimit,
        total_marks: singleTotalMarks,
        assignment_course_id: assignCourseId,
        assignment_year_id: assignYearId || undefined,
        assignment_branch_id: assignBranchId || undefined,
        assignment_semester: assignSemester ? Number(assignSemester) : undefined,
        instructions: singleAiInstructions.trim() || undefined,
      })

      toast.success('AI quiz generation queued. Track progress in Recent Jobs.')
      setSingleAiInstructions('')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to queue AI quiz generation')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <PageLoader variant="form" />
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-linear-to-r from-primary/10 via-card to-primary/5 p-6 shadow-sm border-primary/20">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Merge & Create Quiz</h1>
          </div>
          <p className="text-muted-foreground">
            Create a new quiz by merging multiple subjects into a unified content pool.
          </p>
        </div>
      </section>

      <Tabs defaultValue="merged" className="space-y-4">
        <TabsList className="w-full justify-start h-11 rounded-xl">
          <TabsTrigger value="merged" className="px-5">Merged Quiz</TabsTrigger>
          <TabsTrigger value="single" className="px-5">Single Quiz</TabsTrigger>
        </TabsList>

        <TabsContent value="merged" className="mt-0">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 shadow-md">
          <CardHeader className="border-b pb-6">
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Quiz Details & Subjects
            </CardTitle>
            <CardDescription>Define your merged quiz and select the source subjects</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-8">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5" />
                  Quiz Title
                </label>
                <Input
                  className="rounded-xl h-10 border-primary/20 focus:border-primary shadow-sm"
                  placeholder="e.g. End Semester Mixed Practice"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isSaving}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Short Description</label>
                <Input
                  className="rounded-xl h-10 border-primary/20 focus:border-primary shadow-sm"
                  placeholder="e.g. For self-assessment"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={isSaving}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  Time Limit (mins)
                </label>
                <Input
                  type="number"
                  className="rounded-xl h-10 border-primary/20 shadow-sm"
                  value={timeLimit === 0 ? '' : timeLimit}
                  onChange={(e) => {
                    const next = e.target.value
                    setTimeLimit(next === '' ? 0 : Number.parseInt(next, 10) || 0)
                  }}
                  disabled={isSaving}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-2">
                  <Trophy className="h-3.5 w-3.5" />
                  Total Marks
                </label>
                <Input
                  type="number"
                  className="rounded-xl h-10 border-primary/20 shadow-sm"
                  value={totalMarks === 0 ? '' : totalMarks}
                  onChange={(e) => {
                    const next = e.target.value
                    setTotalMarks(next === '' ? 0 : Number.parseInt(next, 10) || 0)
                  }}
                  disabled={isSaving}
                />
              </div>
            </div>

            {/* Subject Selection */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-secondary/20 p-4 rounded-2xl border border-primary/10">
                <div className="space-y-0.5">
                  <h3 className="font-bold flex items-center gap-2 text-sm text-primary">
                    Select Subjects to Merge
                  </h3>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Search all available domains</p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    className="pl-9 h-10 rounded-xl bg-card border-primary/10 shadow-inner"
                    placeholder="Search by name or code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-100 overflow-y-auto p-2 custom-scrollbar border-2 border-dashed rounded-2xl">
                {filteredSubjects.length > 0 ? (
                  filteredSubjects.map((subject) => {
                    const isSelected = selectedSubjectIds.includes(subject.id)
                    return (
                      <div 
                        key={subject.id}
                        onClick={() => toggleSubject(subject.id)}
                        className={`
                          group cursor-pointer flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200
                          ${isSelected 
                            ? 'bg-primary border-primary text-primary-foreground shadow-lg scale-[0.98]' 
                            : 'bg-card hover:border-primary/40 hover:bg-secondary/10 border-transparent'}
                        `}
                      >
                        <div className="flex flex-col min-w-0 pr-4">
                          <span className="text-sm font-bold truncate leading-none mb-1">{subject.name}</span>
                          <span className={`text-[10px] font-medium ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                            {subject.code || 'SYS-ID-' + subject.id.slice(0, 4)}
                          </span>
                        </div>
                        <div className={`
                          w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors
                          ${isSelected ? 'bg-white border-white text-primary' : 'bg-muted/50 border-primary/10'}
                        `}>
                          {isSelected && <Plus className="h-3.5 w-3.5 stroke-3" />}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="col-span-full py-20 flex flex-col items-center justify-center text-muted-foreground opacity-40">
                    <Search className="h-12 w-12 mb-3" />
                    <p className="font-bold uppercase tracking-tighter">No domains found matching search</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <h3 className="text-sm font-semibold">Assignment Scope (Cascade Hierarchy)</h3>
              <p className="text-xs text-muted-foreground">Course is required. If only course is selected, quiz is visible to all branches and semesters in that course.</p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Assign Course *</label>
                  <select value={mergeAssignCourseId} onChange={(e) => setMergeAssignCourseId(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={isSaving}>
                    <option value="">Select course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Assign Year (optional)</label>
                  <select value={mergeAssignYearId} onChange={(e) => { setMergeAssignYearId(e.target.value); setMergeAssignSemester('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!mergeAssignCourseId || isSaving}>
                    <option value="">Select year</option>
                    {mergeAssignYears.map((year) => (
                      <option key={year.id} value={year.id}>{year.label || `Year ${year.year_number}`}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Assign Branch (optional)</label>
                  <select value={mergeAssignBranchId} onChange={(e) => { setMergeAssignBranchId(e.target.value); setMergeAssignSemester('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!mergeAssignCourseId || isSaving}>
                    <option value="">Select branch</option>
                    {mergeAssignBranches.map((branch) => (
                      <option key={branch.id} value={branch.id}>{branch.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Assign Semester (optional)</label>
                  <select value={mergeAssignSemester} onChange={(e) => setMergeAssignSemester(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!mergeAssignYearId || !mergeAssignBranchId || isSaving}>
                    <option value="">Select semester</option>
                    {mergeAssignSemesters.map((semester) => (
                      <option key={semester.id} value={String(semester.semester_number)}>Semester {semester.semester_number}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-dashed">
              <div className="flex gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] text-muted-foreground uppercase font-black">Selection</span>
                  <span className="text-xl font-black text-primary">{selectedSubjectCount} Subjects</span>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" size="lg" onClick={resetForm} disabled={isSaving} className="rounded-2xl border-primary/20">
                  Reset
                </Button>
                <Button 
                  size="lg"
                  onClick={handleCreateMergeQuiz} 
                  disabled={isSaving || !title.trim() || selectedSubjectIds.length === 0} 
                  className="rounded-2xl px-10 shadow-xl shadow-primary/20 font-bold tracking-tight"
                >
                  {isSaving ? 'Processing...' : 'Merge & Create Quiz'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Info Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-primary/20 bg-primary/5 shadow-inner">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-primary">Intelligence Report</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3 bg-card rounded-xl border border-primary/10">
                <p className="font-bold mb-1">Total Question Coverage</p>
                <p className="text-muted-foreground text-[11px]">Selecting 3+ subjects is recommended for optimal cross-topic assessment variability.</p>
              </div>
              <div className="p-3 bg-card rounded-xl border border-primary/10">
                <p className="font-bold mb-1">Randomization Engine</p>
                <p className="text-muted-foreground text-[11px]">The system will automatically draw questions from all merged domains based on difficulty weights.</p>
              </div>
            </CardContent>
          </Card>

          <div className="bg-muted/50 rounded-3xl p-6 border border-dashed border-muted-foreground/30 text-center">
             <Trophy className="h-8 w-8 mx-auto text-primary/40 mb-3" />
             <p className="text-sm font-medium text-muted-foreground leading-snug">The merged quiz will appear in the student's dashboard immediately after creation.</p>
          </div>
        </div>
      </div>
        </TabsContent>

        <TabsContent value="single" className="mt-0">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  Source Question Pool
                </CardTitle>
                <CardDescription>Select hierarchy filters to choose source questions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Source Course *</label>
                    <select value={sourceCourseId} onChange={(e) => setSourceCourseId(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={isSaving}>
                      <option value="">Select course</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>{course.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Source Year (optional)</label>
                    <select value={sourceYearId} onChange={(e) => { setSourceYearId(e.target.value); setSourceSemester(''); setSourceSubjectId('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!sourceCourseId || isSaving}>
                      <option value="">Select year</option>
                      {sourceYears.map((year) => (
                        <option key={year.id} value={year.id}>{year.label || `Year ${year.year_number}`}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Source Branch (optional)</label>
                    <select value={sourceBranchId} onChange={(e) => { setSourceBranchId(e.target.value); setSourceSemester(''); setSourceSubjectId('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!sourceCourseId || isSaving}>
                      <option value="">Select branch</option>
                      {sourceBranches.map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Source Semester (optional)</label>
                    <select value={sourceSemester} onChange={(e) => { setSourceSemester(e.target.value); setSourceSubjectId('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!sourceYearId || isSaving}>
                      <option value="">Select semester</option>
                      {sourceSemesters.map((semester) => (
                        <option key={semester.id} value={String(semester.semester_number)}>Semester {semester.semester_number}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Source Subject (required for AI)</label>
                    <select value={sourceSubjectId} onChange={(e) => setSourceSubjectId(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={sourceSubjects.length === 0 || isSaving}>
                      <option value="">Select subject</option>
                      {sourceSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">AI Instructions (optional)</label>
                    <textarea
                      value={singleAiInstructions}
                      onChange={(e) => setSingleAiInstructions(e.target.value)}
                      rows={3}
                      placeholder="Focus chapters, difficulty balance, question style, etc."
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      disabled={isSaving}
                    />
                  </div>

                <Button variant="outline" onClick={() => void refreshSourceCount()} disabled={!sourceCourseId || isSaving}>
                  Check Available Questions
                </Button>

                <div className="rounded-xl border p-3 bg-muted/20">
                  <p className="text-xs text-muted-foreground">Questions currently accessible for selected source filters</p>
                  <Badge variant="outline" className="mt-2 text-[10px]">{sourceQuestionCount ?? 0} questions</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  Create Single Quiz (Cascade Assignment)
                </CardTitle>
                <CardDescription>
                  Course only applies to all branches/semesters. Branch narrows scope. Semester narrows further.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Quiz Title</label>
                  <Input
                    className="rounded-xl h-10"
                    placeholder="Quiz Title"
                    value={singleTitle}
                    onChange={(e) => setSingleTitle(e.target.value)}
                    disabled={isSaving}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Question Count</label>
                    <Input
                      type="number"
                      min={1}
                      max={200}
                      value={singleQuestionCount === 0 ? '' : singleQuestionCount}
                      onChange={(e) => {
                        const next = e.target.value
                        setSingleQuestionCount(next === '' ? 0 : Number.parseInt(next, 10) || 0)
                      }}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Time Limit (minutes)</label>
                    <Input
                      type="number"
                      min={1}
                      max={240}
                      value={singleTimeLimit === 0 ? '' : singleTimeLimit}
                      onChange={(e) => {
                        const next = e.target.value
                        setSingleTimeLimit(next === '' ? 0 : Number.parseInt(next, 10) || 0)
                      }}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Total Marks</label>
                    <Input
                      type="number"
                      min={1}
                      max={1000}
                      value={singleTotalMarks === 0 ? '' : singleTotalMarks}
                      onChange={(e) => {
                        const next = e.target.value
                        setSingleTotalMarks(next === '' ? 0 : Number.parseInt(next, 10) || 0)
                      }}
                      disabled={isSaving}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Assign Course *</label>
                    <select value={assignCourseId} onChange={(e) => setAssignCourseId(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={isSaving}>
                      <option value="">Select course</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>{course.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Assign Year (optional)</label>
                    <select value={assignYearId} onChange={(e) => { setAssignYearId(e.target.value); setAssignSemester('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!assignCourseId || isSaving}>
                      <option value="">Select year</option>
                      {assignYears.map((year) => (
                        <option key={year.id} value={year.id}>{year.label || `Year ${year.year_number}`}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Assign Branch (optional)</label>
                    <select value={assignBranchId} onChange={(e) => { setAssignBranchId(e.target.value); setAssignSemester('') }} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!assignCourseId || isSaving}>
                      <option value="">Select branch</option>
                      {assignBranches.map((branch) => (
                        <option key={branch.id} value={branch.id}>{branch.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Assign Semester (optional)</label>
                    <select value={assignSemester} onChange={(e) => setAssignSemester(e.target.value)} className="h-10 rounded-xl border px-3 text-sm w-full" disabled={!assignYearId || !assignBranchId || isSaving}>
                      <option value="">Select semester</option>
                      {assignSemesters.map((semester) => (
                        <option key={semester.id} value={String(semester.semester_number)}>Semester {semester.semester_number}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleCreateSingleQuiz}
                    disabled={isSaving || !sourceCourseId || !singleTitle.trim() || !assignCourseId}
                    className="rounded-xl px-8"
                  >
                    {isSaving ? 'Creating...' : 'Create From Existing Pool'}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleCreateSingleQuizFromAi}
                    disabled={isSaving || !sourceSubjectId || !singleTitle.trim() || !assignCourseId}
                    className="rounded-xl px-8"
                  >
                    {isSaving ? 'Queueing...' : 'Create From AI (Job)'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
