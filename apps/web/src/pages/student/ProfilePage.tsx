import { useEffect, useState } from 'react'
import { studentService } from '@/services/student.service'
import { hierarchyService } from '@/services/hierarchy.service'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageLoader } from '@/components/shared/PageLoader'
import { User, School, Save } from 'lucide-react'
import type { StudentProfile, Course, Branch } from '@/types'

export function ProfilePage() {
  const { updateUserInfo } = useAuth()
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Form State
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [selectedCourse, setSelectedCourse] = useState<string>('')
  const [selectedBranch, setSelectedBranch] = useState<string>('')
  const [selectedSemester, setSelectedSemester] = useState<string>('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prof, allCourses] = await Promise.all([
          studentService.getProfile(),
          hierarchyService.getCourses(),
        ])
        
        setProfile(prof)
        setCourses(allCourses)
        
        // Init form
        setName(prof.name || '')
        setPhone(prof.phone || '')
        setSelectedCourse(prof.course_id || '')
        setSelectedBranch(prof.branch_id || '')
        setSelectedSemester(String(prof.semester || '1'))

        if (prof.course_id) {
          const courseBranches = await hierarchyService.getBranchesByCourse(prof.course_id)
          setBranches(courseBranches)
        }
      } catch (error) {
        toast.error('Failed to load profile data')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleCourseChange = async (courseId: string) => {
    setSelectedCourse(courseId)
    setSelectedBranch('')
    try {
      const courseBranches = await hierarchyService.getBranchesByCourse(courseId)
      setBranches(courseBranches)
    } catch (error) {
      toast.error('Failed to load branches')
    }
  }

  const handleSave = async () => {
    if (!selectedCourse || !selectedBranch || !selectedSemester) {
      toast.error('Please select Course, Branch, and Semester')
      return
    }

    setIsSaving(true)
    try {
      const updated = await studentService.updateProfile({
        name,
        phone,
        course_id: selectedCourse,
        branch_id: selectedBranch,
        semester: parseInt(selectedSemester),
      })
      
      setProfile(updated)
      // Update local auth context if needed
      if (updateUserInfo) {
        updateUserInfo({ name })
      }
      
      toast.success('Profile updated successfully!')
      // Automatically redirect after a short delay if it's the first time
      setTimeout(() => {
        window.location.href = '/'
      }, 1500)
    } catch (error) {
      toast.error('Failed to update profile')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) return <PageLoader variant="dashboard" />

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black tracking-tight">Your Identity</h1>
        <p className="text-muted-foreground font-medium">Keep your academic and personal information up to date.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Card */}
        <Card className="md:col-span-1 border-none shadow-xl bg-linear-to-b from-primary/5 to-transparent rounded-[2rem] overflow-hidden">
          <CardContent className="pt-12 pb-8 flex flex-col items-center text-center space-y-4">
             <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/20 shadow-inner">
                <User className="h-12 w-12 text-primary" />
             </div>
             <div>
                <h2 className="text-xl font-bold">{profile?.name || 'Incomplete'}</h2>
                <p className="text-sm text-muted-foreground font-medium">{profile?.email}</p>
             </div>
             <div className="pt-4 w-full space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest bg-card p-3 rounded-2xl border border-primary/5">
                   <span className="text-muted-foreground">Roll No</span>
                   <span className="text-primary">{profile?.roll_no || 'N/A'}</span>
                </div>
             </div>
          </CardContent>
        </Card>

        {/* Edit Form */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border-none shadow-xl rounded-[2.5rem] bg-card">
            <CardHeader className="p-8 pb-4">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <School className="h-5 w-5 text-primary" />
                Academic Details
              </CardTitle>
              <CardDescription>Select your current course curriculum</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Degree / Course</Label>
                  <Select value={selectedCourse} onValueChange={handleCourseChange}>
                    <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-none">
                      <SelectValue placeholder="Select Course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Branch / Specialization</Label>
                  <Select 
                    value={selectedBranch} 
                    onValueChange={setSelectedBranch}
                    disabled={!selectedCourse}
                  >
                    <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-none">
                      <SelectValue placeholder="Select Branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Current Semester</Label>
                  <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                    <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-none">
                      <SelectValue placeholder="Select Semester" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl rounded-[2.5rem] bg-card">
            <CardHeader className="p-8 pb-4">
               <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Personal Info
               </CardTitle>
            </CardHeader>
            <CardContent className="p-8 pt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Full Name</Label>
                    <Input 
                       value={name} 
                       onChange={(e) => setName(e.target.value)}
                       className="h-12 rounded-xl bg-muted/30 border-none"
                    />
                 </div>
                 <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Phone Number</Label>
                    <Input 
                       value={phone} 
                       onChange={(e) => setPhone(e.target.value)}
                       placeholder="+91 ..."
                       className="h-12 rounded-xl bg-muted/30 border-none"
                    />
                 </div>
              </div>

              <div className="pt-4">
                 <Button 
                    className="w-full h-14 rounded-2xl text-lg font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-95"
                    onClick={handleSave}
                    disabled={isSaving}
                 >
                    {isSaving ? 'Synchronizing...' : (
                       <>
                          <Save className="h-5 w-5 mr-2" />
                          Complete Profile
                       </>
                    )}
                 </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
