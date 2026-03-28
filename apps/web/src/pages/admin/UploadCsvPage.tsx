import { useMemo, useState, useEffect } from 'react'
import { toast } from 'sonner'
import { instructorService } from '@/services/instructor.service'
import { hierarchyService } from '@/services/hierarchy.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Upload, FileText, Loader, AlertCircle, Download, History, RefreshCcw, Sparkles, FileUp } from 'lucide-react'
import type { Course, Branch, AcademicYear, Semester, Subject, CsvImportJob } from '@/types'

type MappingKey =
  | 'question'
  | 'option_a'
  | 'option_b'
  | 'option_c'
  | 'option_d'
  | 'correct_option'
  | 'difficulty'
  | 'images'
  | 'explanation'

type FieldConfig = {
  key: MappingKey
  label: string
  required: boolean
  hints: string[]
}

type UploadActionMode = 'csv' | 'generate' | 'notes'

const FIELD_CONFIGS: FieldConfig[] = [
  { key: 'question', label: 'Question Text', required: true, hints: ['question', 'question_text'] },
  { key: 'option_a', label: 'Option A', required: true, hints: ['option_a', 'a'] },
  { key: 'option_b', label: 'Option B', required: true, hints: ['option_b', 'b'] },
  { key: 'option_c', label: 'Option C', required: false, hints: ['option_c', 'c'] },
  { key: 'option_d', label: 'Option D', required: false, hints: ['option_d', 'd'] },
  { key: 'correct_option', label: 'Correct Option', required: true, hints: ['correct_option', 'answer'] },
  { key: 'difficulty', label: 'Difficulty', required: true, hints: ['difficulty', 'level'] },
  { key: 'images', label: 'Images (comma URLs)', required: false, hints: ['images', 'image_urls'] },
  { key: 'explanation', label: 'Explanation', required: false, hints: ['explanation'] },
]

function formatSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      values.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  values.push(current.trim())
  return values.map((value) => value.replace(/^\uFEFF/, ''))
}

function guessHeader(headers: string[], hints: string[]) {
  const map = new Map(headers.map((header) => [header.toLowerCase().trim(), header]))
  for (const hint of hints) {
    const matched = map.get(hint.toLowerCase().trim())
    if (matched) {
      return matched
    }
  }
  return ''
}

export function UploadCsvPage() {
  const [mode, setMode] = useState<UploadActionMode>('csv')
  const [file, setFile] = useState<File | null>(null)
  const [notesFile, setNotesFile] = useState<File | null>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [mapping, setMapping] = useState<Partial<Record<MappingKey, string>>>({})
  const [questionBankTitle, setQuestionBankTitle] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isUploadingNotes, setIsUploadingNotes] = useState(false)
  const [questionCount, setQuestionCount] = useState(10)
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(20)
  const [instructions, setInstructions] = useState('')

  // Recent jobs
  const [recentJobs, setRecentJobs] = useState<CsvImportJob[]>([])
  const [isLoadingJobs, setIsLoadingJobs] = useState(false)

  // Hierarchy state
  const [courses, setCourses] = useState<Course[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [isLoadingHierarchy, setIsLoadingHierarchy] = useState(true)

  // Selected hierarchy
  const [selectedCourse, setSelectedCourse] = useState<string>('')
  const [selectedBranch, setSelectedBranch] = useState<string>('')
  const [selectedYear, setSelectedYear] = useState<string>('')
  const [selectedSemester, setSelectedSemester] = useState<string>('')
  const [selectedSubject, setSelectedSubject] = useState<string>('')

  // Load courses on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoadingHierarchy(true)
        const [courseData, jobs] = await Promise.all([
          hierarchyService.getCourses(),
          instructorService.getUploadJobs()
        ])
        setCourses(courseData)
        setRecentJobs(jobs)
      } catch (error) {
        console.error('Failed to load initial data:', error)
      } finally {
        setIsLoadingHierarchy(false)
      }
    }
    loadData()
  }, [])

  const fetchJobs = async () => {
    try {
      setIsLoadingJobs(true)
      const jobs = await instructorService.getUploadJobs()
      setRecentJobs(jobs)
    } catch (error) {
           console.error('Failed to refresh jobs:', error)
    } finally {
      setIsLoadingJobs(false)
    }
  }

  // Poll for jobs if there are pending/processing ones
  useEffect(() => {
    const hasActiveJobs = recentJobs.some(j => j.status === 'pending' || j.status === 'processing')
    if (!hasActiveJobs) return

    const interval = setInterval(fetchJobs, 3000)
    return () => clearInterval(interval)
  }, [recentJobs])

  // Load branches when course changes
  useEffect(() => {
    if (!selectedCourse) {
      setBranches([])
      setSelectedBranch('')
      return
    }
    const loadBranches = async () => {
      try {
        const data = await hierarchyService.getBranchesByCourse(selectedCourse)
        setBranches(data)
        setSelectedBranch('')
      } catch (error) {
        console.error('Failed to load branches:', error)
      }
    }
    loadBranches()
  }, [selectedCourse])

  // Load academic years when course changes
  useEffect(() => {
    if (!selectedCourse) {
      setAcademicYears([])
      setSelectedYear('')
      return
    }
    const loadYears = async () => {
      try {
        const data = await hierarchyService.getAcademicYears(selectedCourse)
        setAcademicYears(data)
        setSelectedYear('')
      } catch (error) {
        console.error('Failed to load academic years:', error)
      }
    }
    loadYears()
  }, [selectedCourse])

  // Load semesters when year changes
  useEffect(() => {
    if (!selectedYear) {
      setSemesters([])
      setSelectedSemester('')
      return
    }
    const loadSems = async () => {
      try {
        const data = await hierarchyService.getSemesters(selectedCourse, selectedYear)
        setSemesters(data)
        setSelectedSemester('')
      } catch (error) {
        console.error('Failed to load semesters:', error)
      }
    }
    loadSems()
  }, [selectedCourse, selectedYear])

  // Load subjects when semester changes
  useEffect(() => {
    if (!selectedSemester || !selectedCourse || !selectedBranch) {
      setSubjects([])
      setSelectedSubject('')
      return
    }
    const loadSubjs = async () => {
      try {
        const data = await hierarchyService.getSubjectsBySemester(selectedSemester, selectedCourse, selectedBranch)
        setSubjects(data)
        setSelectedSubject('')
      } catch (error) {
        console.error('Failed to load subjects:', error)
      }
    }
    loadSubjs()
  }, [selectedSemester, selectedCourse, selectedBranch])

  const requiredFields = useMemo(() => FIELD_CONFIGS.filter((field) => field.required), [])
  const hasAllRequiredMappings = requiredFields.every((field) => mapping[field.key])

  const onSelectFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null
    if (!selected) {
      setFile(null)
      setHeaders([])
      setMapping({})
      return
    }

    if (!selected.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please choose a .csv file')
      event.target.value = ''
      setFile(null)
      setHeaders([])
      setMapping({})
      return
    }

    const preview = await selected.slice(0, 16 * 1024).text()
    const firstDataLine = preview
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0)

    if (!firstDataLine) {
      toast.error('CSV appears to be empty')
      setFile(null)
      setHeaders([])
      setMapping({})
      return
    }

    const detectedHeaders = parseCsvLine(firstDataLine)
    if (detectedHeaders.length === 0) {
      toast.error('Could not read CSV headers')
      setFile(null)
      setHeaders([])
      setMapping({})
      return
    }

    const initialMapping: Partial<Record<MappingKey, string>> = {}
    for (const field of FIELD_CONFIGS) {
      const guessed = guessHeader(detectedHeaders, field.hints)
      if (guessed) {
        initialMapping[field.key] = guessed
      }
    }

    setFile(selected)
    setHeaders(detectedHeaders)
    setMapping(initialMapping)
  }

  const onChangeMapping = (field: MappingKey, header: string) => {
    setMapping((prev) => ({ ...prev, [field]: header }))
  }

  const onUpload = async () => {
    if (!file) {
      toast.error('Please select a CSV file first')
      return
    }

    if (!selectedSubject) {
      toast.error('Please select a target subject to link these questions')
      return
    }

    if (!hasAllRequiredMappings) {
      toast.error('Map all required fields before upload')
      return
    }

    setIsUploading(true)
    try {
      const finalizedMapping = Object.fromEntries(
        Object.entries(mapping).filter(([, value]) => Boolean(value))
      ) as Record<string, string>

      if (!questionBankTitle.trim()) {
        toast.error('Please enter a question bank title')
        return
      }

      await instructorService.uploadCsv(file, selectedSubject, questionBankTitle, finalizedMapping)
      void fetchJobs()
      toast.success('CSV uploaded. Question bank import has started.')
      setFile(null)
      setQuestionBankTitle('')
      setHeaders([])
      setMapping({})
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to upload CSV')
    } finally {
      setIsUploading(false)
    }
  }

  const onGeneratePractice = async () => {
    if (!selectedSubject) {
      toast.error('Please select a target subject first')
      return
    }

    if (!questionBankTitle.trim()) {
      toast.error('Please enter a question bank title')
      return
    }

    if (questionCount < 5 || questionCount > 40) {
      toast.error('Question count must be between 5 and 40')
      return
    }

    if (timeLimitMinutes < 1 || timeLimitMinutes > 180) {
      toast.error('Time limit must be between 1 and 180 minutes')
      return
    }

    setIsGenerating(true)
    try {
      await instructorService.generatePracticeSet({
        subject_id: selectedSubject,
        title: questionBankTitle.trim(),
        question_count: questionCount,
        time_limit_minutes: timeLimitMinutes,
        instructions: instructions.trim() || undefined,
      })

      void fetchJobs()
      toast.success('AI generation queued. Track progress in Recent Jobs.')
      setQuestionBankTitle('')
      setInstructions('')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate practice set')
    } finally {
      setIsGenerating(false)
    }
  }

  const onUploadNotes = async () => {
    if (!selectedSubject) {
      toast.error('Please select a target subject first')
      return
    }

    if (!notesFile) {
      toast.error('Please upload a PDF notes file')
      return
    }

    if (!questionBankTitle.trim()) {
      toast.error('Please enter a question bank title')
      return
    }

    if (questionCount < 5 || questionCount > 40) {
      toast.error('Question count must be between 5 and 40')
      return
    }

    if (timeLimitMinutes < 1 || timeLimitMinutes > 180) {
      toast.error('Time limit must be between 1 and 180 minutes')
      return
    }

    setIsUploadingNotes(true)
    try {
      await instructorService.generatePracticeSetFromNotes(notesFile, {
        subject_id: selectedSubject,
        title: questionBankTitle.trim(),
        question_count: questionCount,
        time_limit_minutes: timeLimitMinutes,
        instructions: instructions.trim() || undefined,
      })

      void fetchJobs()
      toast.success('Notes-to-quiz generation queued. Track progress in Recent Jobs.')
      setNotesFile(null)
      setQuestionBankTitle('')
      setInstructions('')
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate from notes PDF')
    } finally {
      setIsUploadingNotes(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'done': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
      case 'processing': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'failed': return 'bg-rose-100 text-rose-700 border-rose-200'
      default: return 'bg-slate-100 text-slate-700 border-slate-200'
    }
  }

  const getJobTypeLabel = (jobType: CsvImportJob['job_type']) => {
    switch (jobType) {
      case 'ai_generate':
        return 'AI Job'
      case 'ai_direct_quiz':
        return 'AI Direct Quiz'
      case 'notes_to_quiz':
        return 'Notes To Quiz'
      default:
        return 'CSV Import'
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-card/70 p-6 shadow-sm border-primary/20 bg-linear-to-r from-primary/5 to-transparent">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Question Bank Studio</h1>
          <p className="text-muted-foreground">
            Upload CSV, generate with AI, or extract from notes to build question banks. Duplicate and repeated questions are filtered.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Question Authoring Studio
            </CardTitle>
            <CardDescription>Choose how you want to add questions into a subject-specific question bank</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                variant={mode === 'csv' ? 'default' : 'outline'}
                className="rounded-xl"
                onClick={() => setMode('csv')}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload CSV
              </Button>
              <Button
                variant={mode === 'generate' ? 'default' : 'outline'}
                className="rounded-xl"
                onClick={() => setMode('generate')}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Generate With AI
              </Button>
              <Button
                variant={mode === 'notes' ? 'default' : 'outline'}
                className="rounded-xl"
                onClick={() => setMode('notes')}
              >
                <FileUp className="mr-2 h-4 w-4" />
                Upload Notes
              </Button>
            </div>

            {/* Hierarchy Selection */}
            <div className="space-y-3 rounded-2xl border bg-secondary/10 p-5">
              <h3 className="font-bold text-sm text-primary mb-2">Target Subject Scope</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Course</label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    disabled={isLoadingHierarchy || isUploading}
                    className="w-full h-10 px-3 rounded-xl border-primary/10 bg-card text-sm focus:ring-2 focus:ring-primary shadow-sm"
                  >
                    <option value="">Select course...</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Branch</label>
                  <select
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    disabled={!selectedCourse || isUploading}
                    className="w-full h-10 px-3 rounded-xl border-primary/10 bg-card text-sm shadow-sm"
                  >
                    <option value="">Select branch...</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Year</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    disabled={!selectedBranch || isUploading}
                    className="w-full h-10 px-3 rounded-xl border-primary/10 bg-card text-sm shadow-sm"
                  >
                    <option value="">Select year...</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        Year {year.year_number}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Semester</label>
                  <select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    disabled={!selectedYear || isUploading}
                    className="w-full h-10 px-3 rounded-xl border-primary/10 bg-card text-sm shadow-sm"
                  >
                    <option value="">Select semester...</option>
                    {semesters.map((semester) => (
                      <option key={semester.id} value={semester.id}>
                        Semester {semester.semester_number}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Final Subject Subject *</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    disabled={!selectedSemester || isUploading}
                    className="w-full h-10 px-3 rounded-xl border-primary/20 bg-card text-sm font-bold shadow-sm"
                  >
                    <option value="">Choose target subject...</option>
                    {subjects.map((subj) => (
                      <option key={subj.id} value={subj.id}>
                        {subj.name} ({subj.code || 'N/A'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Question Bank Title *</label>
                  <Input 
                    placeholder="e.g. Thermodynamics Core Bank"
                    value={questionBankTitle}
                    onChange={(e) => setQuestionBankTitle(e.target.value)}
                    disabled={isUploading || isGenerating || isUploadingNotes}
                    className="rounded-xl h-11 border-primary/20 shadow-sm font-medium"
                  />
                </div>

                {mode !== 'csv' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Questions Count</label>
                      <Input
                        type="number"
                        min={5}
                        max={40}
                        value={questionCount === 0 ? '' : questionCount}
                        onChange={(e) => {
                          const next = e.target.value
                          setQuestionCount(next === '' ? 0 : Number(next))
                        }}
                        disabled={isGenerating || isUploadingNotes}
                        className="rounded-xl h-10"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Time Limit (minutes)</label>
                      <Input
                        type="number"
                        min={1}
                        max={180}
                        value={timeLimitMinutes === 0 ? '' : timeLimitMinutes}
                        onChange={(e) => {
                          const next = e.target.value
                          setTimeLimitMinutes(next === '' ? 0 : Number(next))
                        }}
                        disabled={isGenerating || isUploadingNotes}
                        className="rounded-xl h-10"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Generation Instructions (optional)</label>
                      <textarea
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        rows={4}
                        placeholder="Example: focus on numerical reasoning, include conceptual traps, avoid repeated formulas"
                        disabled={isGenerating || isUploadingNotes}
                        className="w-full rounded-xl border border-primary/20 bg-card px-3 py-2 text-sm shadow-sm"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {mode === 'csv' && (
              <div className="space-y-2">
                <label className="text-sm font-bold">Select CSV File</label>
                <Input type="file" accept=".csv,text/csv" onChange={onSelectFile} disabled={isUploading} className="rounded-xl h-11" />
              </div>
            )}

            {mode === 'notes' && (
              <div className="space-y-2">
                <label className="text-sm font-bold">Upload Notes PDF</label>
                <Input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => setNotesFile(event.target.files?.[0] ?? null)}
                  disabled={isUploadingNotes}
                  className="rounded-xl h-11"
                />
              </div>
            )}

            {mode === 'csv' && file && (
              <div className="rounded-2xl border-2 border-dashed bg-secondary/20 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{file.name}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-black">{formatSize(file.size)}</p>
                  </div>
                </div>
                <Badge variant={hasAllRequiredMappings ? 'success' : 'outline'}>
                  {hasAllRequiredMappings ? 'Ready to parse' : 'Incomplete Map'}
                </Badge>
              </div>
            )}

            {mode === 'notes' && notesFile && (
              <div className="rounded-2xl border-2 border-dashed bg-secondary/20 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{notesFile.name}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-black">{formatSize(notesFile.size)}</p>
                  </div>
                </div>
                <Badge variant="outline">PDF Ready</Badge>
              </div>
            )}

            {mode === 'csv' && headers.length > 0 && (
              <div className="space-y-4 rounded-2xl border p-5 bg-card">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black uppercase tracking-tighter">Schema Mapping</h4>
                  <p className="text-[10px] text-muted-foreground">Required fields must match CSV columns</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {FIELD_CONFIGS.map((field) => (
                    <div key={field.key} className="space-y-1.5">
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                        {field.label}
                        {field.required && <span className="text-rose-500">*</span>}
                      </p>
                      <select
                        value={mapping[field.key] ?? ''}
                        onChange={(event) => onChangeMapping(field.key, event.target.value)}
                        className="h-10 w-full rounded-xl border bg-background px-3 text-sm shadow-sm"
                        disabled={isUploading}
                      >
                        <option value="">Not mapped</option>
                        {headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === 'csv' && (
              <Button
                onClick={onUpload}
                disabled={!file || isUploading || !hasAllRequiredMappings}
                size="lg"
                className="w-full sm:w-auto rounded-xl px-12 shadow-lg shadow-primary/20 font-bold"
              >
                {isUploading ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                {isUploading ? 'Processing File...' : 'Import To Question Bank'}
              </Button>
            )}

            {mode === 'generate' && (
              <Button
                onClick={onGeneratePractice}
                disabled={!selectedSubject || !questionBankTitle.trim() || isGenerating}
                size="lg"
                className="w-full sm:w-auto rounded-xl px-12 shadow-lg shadow-primary/20 font-bold"
              >
                {isGenerating ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                {isGenerating ? 'Generating Questions...' : 'Generate For Question Bank'}
              </Button>
            )}

            {mode === 'notes' && (
              <Button
                onClick={onUploadNotes}
                disabled={!selectedSubject || !questionBankTitle.trim() || !notesFile || isUploadingNotes}
                size="lg"
                className="w-full sm:w-auto rounded-xl px-12 shadow-lg shadow-primary/20 font-bold"
              >
                {isUploadingNotes ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}
                {isUploadingNotes ? 'Generating From Notes...' : 'Upload Notes To Question Bank'}
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-md overflow-hidden">
            <CardHeader className="bg-muted/30">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="h-4 w-4" />
                  Recent Jobs
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={fetchJobs} disabled={isLoadingJobs}>
                   <RefreshCcw className={`h-4 w-4 ${isLoadingJobs ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
               <div className="divide-y max-h-125 overflow-y-auto">
                 {recentJobs.length > 0 ? (
                   recentJobs.map(job => (
                     <div key={job.id} className="p-4 hover:bg-muted/20 transition-colors">
                       <div className="flex items-start justify-between gap-1 mb-2">
                         <div className="min-w-0">
                           <p className="text-xs font-bold truncate leading-none mb-1">{job.filename}</p>
                           <p className="text-[10px] text-muted-foreground font-mono">{job.id.slice(0, 8)}</p>
                           <p className="text-[10px] text-muted-foreground mt-1">{getJobTypeLabel(job.job_type)}</p>
                         </div>
                         <Badge variant="outline" className={`text-[10px] h-5 rounded-md ${getStatusColor(job.status)}`}>
                            {job.status}
                         </Badge>
                       </div>
                       
                       {job.status === 'done' && job.summary && (
                         <div className="flex gap-3 text-[10px] font-bold uppercase">
                           <span className="text-emerald-600">{job.summary.processed || 0} Saved</span>
                           {job.job_type === 'csv_import' && <span className="text-amber-600">{job.summary.duplicates || 0} Duplicates</span>}
                           <span className="text-rose-600">{job.summary.errors || 0} Failed</span>
                         </div>
                       )}

                       {job.status === 'failed' && job.summary?.error && (
                         <p className="text-[10px] text-rose-600 font-medium line-clamp-2 mt-1">
                           Error: {job.summary.error}
                         </p>
                       )}
                       
                       {job.status === 'processing' && (
                         <div className="h-1 w-full bg-blue-100 rounded-full overflow-hidden mt-1">
                           <div className="h-full bg-blue-500 animate-[shimmer_2s_infinite] w-1/3" />
                         </div>
                       )}
                     </div>
                   ))
                 ) : (
                   <div className="p-10 text-center text-muted-foreground italic text-xs">
                     No previous tasks found
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>

          <Card className="shadow-xs border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-[11px] text-muted-foreground">
              <Button asChild variant="outline" className="w-full rounded-xl h-9 border-primary/20">
                <a href="/sample-questions.csv" download>
                  <Download className="mr-2 h-4 w-4" />
                  Download Sample CSV
                </a>
              </Button>
              <ul className="space-y-2 list-disc pl-4">
                <li>Correct Option should be A, B, C, or D.</li>
                <li>Difficulty: easy, medium, or hard.</li>
                <li>Images: URL strings separated by commas.</li>
              </ul>
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800">
                <AlertCircle className="h-4 w-4 mb-1" />
                Wait for the "Done" status before creating quizzes from this bank.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
