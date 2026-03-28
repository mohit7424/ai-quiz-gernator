import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { instructorService } from '@/services/instructor.service';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageLoader } from '@/components/shared/PageLoader';
import { FileUp, BarChart3, Users, HelpCircle, TrendingUp, Layers, Filter, RefreshCw, BookOpen } from 'lucide-react';
import type { QuestionStat, StudentProgress, Course, Branch, AcademicYear, Semester, Subject } from '@/types';
import { hierarchyService } from '@/services/hierarchy.service';

export const InstructorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<QuestionStat[]>([]);
  const [students, setStudents] = useState<StudentProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter State
  const [courses, setCourses] = useState<Course[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  // Load hierarchy data
  useEffect(() => {
    const loadHierarchy = async () => {
      try {
        const courseData = await hierarchyService.getCourses();
        setCourses(courseData);
      } catch (error) {
        console.error('Failed to load courses:', error);
      }
    };
    loadHierarchy();
  }, []);

  useEffect(() => {
    if (selectedCourse !== 'all') {
      hierarchyService.getBranchesByCourse(selectedCourse).then(setBranches);
      setSelectedBranch('all');
    } else {
      setBranches([]);
    }
  }, [selectedCourse]);

  useEffect(() => {
    if (selectedBranch !== 'all' && selectedCourse !== 'all') {
      hierarchyService.getAcademicYears(selectedCourse).then(setYears);
      setSelectedYear('all');
    } else {
      setYears([]);
    }
  }, [selectedBranch, selectedCourse]);

  useEffect(() => {
    if (selectedYear !== 'all') {
      hierarchyService.getSemesters(selectedCourse, selectedYear).then(setSemesters);
      setSelectedSemester('all');
    } else {
      setSemesters([]);
    }
  }, [selectedYear]);

  useEffect(() => {
    if (selectedSemester !== 'all') {
      hierarchyService.getSubjectsBySemester(selectedSemester, selectedCourse, selectedBranch).then(setSubjects);
      setSelectedSubject('all');
    } else {
      setSubjects([]);
    }
  }, [selectedSemester]);

  const loadData = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      else setIsRefreshing(true);

      const filters: any = {};
      if (selectedCourse !== 'all') filters.courseId = selectedCourse;
      if (selectedBranch !== 'all') filters.branchId = selectedBranch;
      if (selectedSemester !== 'all') filters.semesterId = selectedSemester;
      if (selectedSubject !== 'all') filters.subjectId = selectedSubject;

      // Special handling for year number
      if (selectedYear !== 'all') {
        const yearObj = years.find(y => y.id === selectedYear);
        if (yearObj) filters.year = yearObj.year_number;
      }

      const [questionStats, studentProgress] = await Promise.all([
        instructorService.getQuestionStats(filters),
        instructorService.getStudentProgress(filters),
      ]);
      setStats(questionStats);
      setStudents(studentProgress);
    } catch (error: any) {
      toast.error('Failed to load dashboard data');
      console.error(error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCourse, selectedBranch, selectedYear, selectedSemester, selectedSubject]);

  if (isLoading) {
    return <PageLoader variant="dashboard" />;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-linear-to-r from-secondary via-card to-secondary/40 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Instructor Dashboard</h1>
          <p className="text-muted-foreground font-medium">Real-time performance metrics and curriculum tools.</p>
        </div>
        <div className="flex items-center gap-2">
           <Button variant="outline" size="icon" onClick={() => loadData(true)} disabled={isRefreshing} title="Refresh Data">
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
           </Button>
        </div>
      </section>

      {/* Filters Section */}
      <Card className="border-primary/10 shadow-sm bg-muted/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3 text-sm font-bold text-primary/80 uppercase tracking-wider">
            <Filter className="h-4 w-4" />
            Curriculum Filters
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Course</label>
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full h-9 rounded-lg border bg-background text-xs px-2 focus:ring-1 focus:ring-primary outline-none"
              >
                <option value="all">All Courses</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                disabled={selectedCourse === 'all'}
                className="w-full h-9 rounded-lg border bg-background text-xs px-2 focus:ring-1 focus:ring-primary outline-none disabled:opacity-50"
              >
                <option value="all">All Branches</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                disabled={selectedBranch === 'all'}
                className="w-full h-9 rounded-lg border bg-background text-xs px-2 focus:ring-1 focus:ring-primary outline-none disabled:opacity-50"
              >
                <option value="all">All Years</option>
                {years.map(y => <option key={y.id} value={y.id}>Year {y.year_number}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Semester</label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                disabled={selectedYear === 'all'}
                className="w-full h-9 rounded-lg border bg-background text-xs px-2 focus:ring-1 focus:ring-primary outline-none disabled:opacity-50"
              >
                <option value="all">All Semesters</option>
                {semesters.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                disabled={selectedSemester === 'all'}
                className="w-full h-9 rounded-lg border bg-background text-xs px-2 focus:ring-1 focus:ring-primary outline-none disabled:opacity-50"
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1 font-medium">Total Questions</p>
                <p className="text-3xl font-bold">{stats.length}</p>
              </div>
              <HelpCircle className="h-8 w-8 text-primary/80" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-600 shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1 font-medium">Active Students</p>
                <p className="text-3xl font-bold">{students.length}</p>
              </div>
              <Users className="h-8 w-8 text-purple-600/80" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-600 shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1 font-medium">Avg Success Rate</p>
                <p className="text-3xl font-bold">
                  {stats.length > 0
                    ? (stats.reduce((a, q) => a + q.successRate, 0) / stats.length).toFixed(1)
                    : 0}
                  %
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-emerald-600/80" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-600 shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1 font-medium">Avg Mastery</p>
                <p className="text-3xl font-bold">
                  {students.length > 0
                    ? (students.reduce((a, s) => a + s.avgMastery, 0) / students.length).toFixed(1)
                    : 0}
                  %
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-amber-600/80" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Tabs defaultValue="questions" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2 gap-1 rounded-xl p-1 bg-muted/50 border">
              <TabsTrigger value="questions" className="rounded-lg">Learning Analytics</TabsTrigger>
              <TabsTrigger value="students" className="rounded-lg">Student Progress</TabsTrigger>
            </TabsList>

            <TabsContent value="questions">
              <Card>
                <CardHeader className="pb-3 border-b">
                  <CardTitle>Question Performance</CardTitle>
                  <CardDescription>Identifying difficult concepts across your subjects</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-3 max-h-100 overflow-y-auto pr-2 custom-scrollbar">
                    {stats.length > 0 ? (
                      stats.slice(0, 15).map((stat) => (
                        <div key={stat.id} className="p-3 border rounded-xl hover:bg-muted/30 transition-colors space-y-2">
                          <div className="flex items-start justify-between gap-4">
                            <p className="font-medium text-sm leading-relaxed">{stat.text}</p>
                            <Badge
                              variant={
                                stat.successRate >= 70
                                  ? 'success'
                                  : stat.successRate >= 40
                                    ? 'default'
                                    : 'destructive'
                              }
                              className="shrink-0"
                            >
                              {stat.successRate.toFixed(1)}%
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="bg-muted px-2 py-0.5 rounded-sm">{stat.totalCorrect} Correct</span>
                            <span>•</span>
                            <span>{stat.totalAttempts} Global Attempts</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-muted-foreground italic">No analytic data available yet</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="students">
              <Card>
                <CardHeader className="pb-3 border-b">
                  <CardTitle>Student Insights</CardTitle>
                  <CardDescription>Individual performance metrics for active participants</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-2 max-h-100 overflow-y-auto pr-2 custom-scrollbar">
                    {students.length > 0 ? (
                      students.slice(0, 15).map((student) => (
                        <div key={student.studentId} className="p-3 border rounded-xl flex items-center justify-between hover:bg-muted/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                              {student.name[0]}
                            </div>
                            <div>
                              <p className="font-semibold text-sm">{student.name}</p>
                              <p className="text-xs text-muted-foreground font-mono">{student.rollNo}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-primary">{student.avgMastery.toFixed(1)}%</p>
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{student.totalAttempts} attempts</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-muted-foreground italic">No student progress data found</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-6">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileUp className="w-5 h-5 text-primary" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={() => navigate('/instructor/upload')} className="w-full justify-start gap-2 h-11 shadow-sm">
                <FileUp className="w-4 h-4" />
                Manage Question Bank
              </Button>
              <Button variant="outline" onClick={() => navigate('/instructor/question-banks')} className="w-full justify-start gap-2 h-11">
                <BookOpen className="w-4 h-4" />
                Question Bank Manager
              </Button>
              <Button variant="outline" onClick={() => navigate('/instructor/categories')} className="w-full justify-start gap-2 h-11">
                <Layers className="w-4 h-4" />
                Merge & Create Quiz
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm border-dashed">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Content Status</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3">
              <div className="flex justify-between items-center p-2 rounded-lg bg-muted/40">
                <span>CSV Upload Capability</span>
                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">Enabled</Badge>
              </div>
              <div className="flex justify-between items-center p-2 rounded-lg bg-muted/40">
                <span>Subject Coverage</span>
                <span className="text-foreground font-medium">Automatic</span>
              </div>
              <p className="pt-2 italic">
                Imported and generated content now lands in question banks first. Build quizzes from curated banks.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
