import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { hierarchyService } from '@/services/hierarchy.service';
import { toast } from 'sonner';
import type { Course, Branch, AcademicYear, Subject } from '@/types';

// Virtual Semester interface for UI
interface VirtualSemester {
  id: string;
  semester_number: number;
  label: string;
}

type Tab = 'courses' | 'branches' | 'years' | 'subjects';

export const HierarchyManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('courses');
  const [error, setError] = useState<string | null>(null);

  // Course state
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseForm, setCourseForm] = useState({ name: '', code: '' });
  const [editingCourse, setEditingCourse] = useState<string | null>(null);

  // Branch state
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedCourseForBranches, setSelectedCourseForBranches] = useState('');
  const [branchForm, setBranchForm] = useState({ name: '', code: '' });
  const [editingBranch, setEditingBranch] = useState<string | null>(null);

  // Academic year state
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [selectedCourseForYears, setSelectedCourseForYears] = useState('');
  const [yearForm, setYearForm] = useState({ year_number: '', label: '' });
  const [editingYear, setEditingYear] = useState<string | null>(null);

  // Subject state
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [branchesForSubjects, setBranchesForSubjects] = useState<Branch[]>([]);
  const [yearsForSubjects, setYearsForSubjects] = useState<AcademicYear[]>([]);
  const [semestersForSubjects, setSemestersForSubjects] = useState<VirtualSemester[]>([]);
  const [selectedCourseForSubjects, setSelectedCourseForSubjects] = useState('');
  const [selectedBranchForSubjects, setSelectedBranchForSubjects] = useState('');
  const [selectedYearForSubjects, setSelectedYearForSubjects] = useState('');
  const [selectedSemesterForSubjects, setSelectedSemesterForSubjects] = useState('');
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', description: '' });
  const [editingSubject, setEditingSubject] = useState<string | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) => {
    const maybeErr = err as { response?: { data?: { message?: string } } };
    return maybeErr?.response?.data?.message || fallback;
  };

  // Load courses
  const loadCourses = async () => {
    try {
      const data = await hierarchyService.getCourses();
      setCourses(data);
    } catch (err) {
      setError('Failed to load courses');
      console.error(err);
      toast.error('Failed to load courses');
    }
  };

  const loadBranches = async (courseId: string) => {
    try {
      const data = await hierarchyService.getBranchesByCourse(courseId);
      setBranches(data);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to load branches');
      setError(message);
      toast.error(message);
    }
  };

  const loadYears = async (courseId: string) => {
    try {
      const data = await hierarchyService.getAcademicYears(courseId);
      setYears(data);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to load academic years');
      setError(message);
      toast.error(message);
    }
  };

  const loadSubjects = async (semesterNum: string) => {
    try {
      const data = await hierarchyService.getSubjectsBySemester(
        semesterNum,
        selectedCourseForSubjects,
        selectedBranchForSubjects
      );
      setSubjects(data);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to load subjects');
      setError(message);
      toast.error(message);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (!selectedCourseForBranches) {
      setBranches([]);
      return;
    }
    loadBranches(selectedCourseForBranches);
  }, [selectedCourseForBranches]);

  useEffect(() => {
    if (!selectedCourseForYears) {
      setYears([]);
      return;
    }
    loadYears(selectedCourseForYears);
  }, [selectedCourseForYears]);

  useEffect(() => {
    const loadSubjectDependencies = async () => {
      if (!selectedCourseForSubjects) {
        setBranchesForSubjects([]);
        setSelectedBranchForSubjects('');
        setYearsForSubjects([]);
        setSelectedYearForSubjects('');
        setSemestersForSubjects([]);
        setSelectedSemesterForSubjects('');
        setSubjects([]);
        return;
      }

      try {
        const loadedBranches = await hierarchyService.getBranchesByCourse(selectedCourseForSubjects);
        setBranchesForSubjects(loadedBranches);

        if (!selectedBranchForSubjects) {
          setYearsForSubjects([]);
          setSelectedYearForSubjects('');
          setSemestersForSubjects([]);
          setSubjects([]);
          return;
        }

        const loadedYears = await hierarchyService.getAcademicYears(selectedCourseForSubjects);
        setYearsForSubjects(loadedYears);

        if (!selectedYearForSubjects) {
          setSemestersForSubjects([]);
          setSubjects([]);
          return;
        }

        const loadedSemesters = await hierarchyService.getSemesters(selectedCourseForSubjects, selectedYearForSubjects);
        setSemestersForSubjects(loadedSemesters);

        if (!selectedSemesterForSubjects) {
          setSubjects([]);
          return;
        }

        await loadSubjects(selectedSemesterForSubjects);
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to load subject dependencies');
        setError(message);
        toast.error(message);
      }
    };

    loadSubjectDependencies();
  }, [selectedCourseForSubjects, selectedBranchForSubjects, selectedYearForSubjects, selectedSemesterForSubjects]);

  // Course handlers
  const handleCreateCourse = async () => {
    try {
      setError(null);
      if (!courseForm.name || !courseForm.code) {
        setError('Name and code are required');
        return;
      }
      await hierarchyService.createCourse(courseForm);
      setCourseForm({ name: '', code: '' });
      setEditingCourse(null);
      await loadCourses();
      toast.success('Course created successfully');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create course');
      toast.error(err?.response?.data?.message || 'Failed to create course');
    }
  };

  const handleUpdateCourse = async (id: string) => {
    try {
      setError(null);
      await hierarchyService.updateCourse(id, courseForm);
      setCourseForm({ name: '', code: '' });
      setEditingCourse(null);
      await loadCourses();
      toast.success('Course updated successfully');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update course');
      toast.error(err?.response?.data?.message || 'Failed to update course');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (confirm('Delete this course? All associated data will be affected.')) {
      try {
        setError(null);
        await hierarchyService.deleteCourse(id);
        await loadCourses();
        toast.success('Course deleted successfully');
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to delete course');
        toast.error(err?.response?.data?.message || 'Failed to delete course');
      }
    }
  };

  const handleEditCourse = (course: Course) => {
    setCourseForm({ name: course.name, code: course.code });
    setEditingCourse(course.id);
  };

  const handleCreateBranch = async () => {
    if (!selectedCourseForBranches || !branchForm.name) {
      setError('Select a course and enter branch name');
      return;
    }

    try {
      setError(null);
      await hierarchyService.createBranch({
        course_id: selectedCourseForBranches,
        name: branchForm.name,
        code: branchForm.code || undefined,
      });
      setBranchForm({ name: '', code: '' });
      setEditingBranch(null);
      await loadBranches(selectedCourseForBranches);
      toast.success('Branch created successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to create branch');
      setError(message);
      toast.error(message);
    }
  };

  const handleUpdateBranch = async (branchId: string) => {
    try {
      setError(null);
      await hierarchyService.updateBranch(branchId, {
        name: branchForm.name,
        code: branchForm.code || undefined,
      });
      setBranchForm({ name: '', code: '' });
      setEditingBranch(null);
      await loadBranches(selectedCourseForBranches);
      toast.success('Branch updated successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to update branch');
      setError(message);
      toast.error(message);
    }
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (!confirm('Delete this branch?')) {
      return;
    }

    try {
      setError(null);
      await hierarchyService.deleteBranch(branchId);
      await loadBranches(selectedCourseForBranches);
      toast.success('Branch deleted successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to delete branch');
      setError(message);
      toast.error(message);
    }
  };

  const handleEditBranch = (branch: Branch) => {
    setBranchForm({ name: branch.name, code: branch.code || '' });
    setEditingBranch(branch.id);
  };

  const handleCreateYear = async () => {
    if (!selectedCourseForYears || !yearForm.year_number) {
      setError('Select course and enter year number');
      return;
    }

    try {
      setError(null);
      await hierarchyService.createAcademicYear({
        course_id: selectedCourseForYears,
        year_number: Number(yearForm.year_number),
        label: yearForm.label || undefined,
      });
      setYearForm({ year_number: '', label: '' });
      setEditingYear(null);
      await loadYears(selectedCourseForYears);
      toast.success('Academic year created successfully. Semesters are aligned automatically for this year.');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to create academic year');
      setError(message);
      toast.error(message);
    }
  };

  const handleUpdateYear = async (yearId: string) => {
    try {
      setError(null);
      await hierarchyService.updateAcademicYear(yearId, {
        year_number: Number(yearForm.year_number),
        label: yearForm.label || undefined,
      });
      setYearForm({ year_number: '', label: '' });
      setEditingYear(null);
      await loadYears(selectedCourseForYears);
      toast.success('Academic year updated successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to update academic year');
      setError(message);
      toast.error(message);
    }
  };

  const handleDeleteYear = async (yearId: string) => {
    if (!confirm('Delete this academic year?')) {
      return;
    }

    try {
      setError(null);
      await hierarchyService.deleteAcademicYear(yearId);
      await loadYears(selectedCourseForYears);
      toast.success('Academic year deleted successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to delete academic year');
      setError(message);
      toast.error(message);
    }
  };

  const handleEditYear = (year: AcademicYear) => {
    setYearForm({ year_number: String(year.year_number), label: year.label || '' });
    setEditingYear(year.id);
  };

  const handleCreateSubject = async () => {
    if (!selectedCourseForSubjects || !selectedBranchForSubjects || !selectedSemesterForSubjects || !subjectForm.name) {
      setError('Select course, branch, semester, and enter subject name');
      return;
    }

    try {
      setError(null);
      await hierarchyService.createSubject({
        course_id: selectedCourseForSubjects,
        branch_id: selectedBranchForSubjects,
        semester: parseInt(selectedSemesterForSubjects),
        name: subjectForm.name,
        code: subjectForm.code || undefined,
        description: subjectForm.description || undefined,
      });
      setSubjectForm({ name: '', code: '', description: '' });
      setEditingSubject(null);
      await loadSubjects(selectedSemesterForSubjects);
      toast.success('Subject created successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to create subject');
      setError(message);
      toast.error(message);
    }
  };

  const handleUpdateSubject = async (subjectId: string) => {
    try {
      setError(null);
      await hierarchyService.updateSubject(subjectId, {
        name: subjectForm.name,
        code: subjectForm.code || undefined,
        description: subjectForm.description || undefined,
      });
      setSubjectForm({ name: '', code: '', description: '' });
      setEditingSubject(null);
      await loadSubjects(selectedSemesterForSubjects);
      toast.success('Subject updated successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to update subject');
      setError(message);
      toast.error(message);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!confirm('Delete this subject?')) {
      return;
    }

    try {
      setError(null);
      await hierarchyService.deleteSubject(subjectId);
      await loadSubjects(selectedSemesterForSubjects);
      toast.success('Subject deleted successfully');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to delete subject');
      setError(message);
      toast.error(message);
    }
  };

  const handleEditSubject = (subject: Subject) => {
    setSubjectForm({ name: subject.name, code: subject.code || '', description: subject.description || '' });
    setEditingSubject(subject.id);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-linear-to-r from-secondary via-card to-secondary/40 p-6 shadow-sm">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Manage Academic Hierarchy</h1>
          <p className="text-muted-foreground">Create and manage courses, branches, years, and subjects</p>
        </div>
      </section>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b flex-wrap">
        {(['courses', 'branches', 'years', 'subjects'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-semibold ${
              activeTab === tab ? 'border-b-2 border-blue-600 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Courses Tab */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">{editingCourse ? 'Edit Course' : 'Add New Course'}</h2>
            <div className="space-y-3">
              <Input
                placeholder="Course Name"
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
              />
              <Input
                placeholder="Course Code"
                value={courseForm.code}
                onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => (editingCourse ? handleUpdateCourse(editingCourse) : handleCreateCourse())}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
                >
                  {editingCourse ? 'Update' : 'Add'}
                </Button>
                {editingCourse && (
                  <Button
                    onClick={() => {
                      setEditingCourse(null);
                      setCourseForm({ name: '', code: '' });
                    }}
                    className="bg-gray-600 hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            {courses.map((course) => (
              <div key={course.id} className="bg-white dark:bg-slate-950 p-4 rounded-lg shadow">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold">{course.name}</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">Code: {course.code}</p>
                  </div>
                  <div className="space-x-2">
                    <Button
                      onClick={() => handleEditCourse(course)}
                      className="bg-yellow-600 hover:bg-yellow-700 dark:bg-yellow-700 dark:hover:bg-yellow-800 text-xs py-1 px-2"
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => handleDeleteCourse(course.id)}
                      className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-xs py-1 px-2"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Branches Tab */}
      {activeTab === 'branches' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow space-y-4">
            <h2 className="text-xl font-semibold">Manage Branches</h2>
            <select
              value={selectedCourseForBranches}
              onChange={(e) => setSelectedCourseForBranches(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>

            <div className="space-y-3">
              <Input
                placeholder="Branch Name"
                value={branchForm.name}
                onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              />
              <Input
                placeholder="Branch Code (optional)"
                value={branchForm.code}
                onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
              />
              <div className="flex gap-2">
                <Button onClick={() => (editingBranch ? handleUpdateBranch(editingBranch) : handleCreateBranch())}>
                  {editingBranch ? 'Update Branch' : 'Add Branch'}
                </Button>
                {editingBranch && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditingBranch(null);
                      setBranchForm({ name: '', code: '' });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            {branches.map((branch) => (
              <div key={branch.id} className="bg-white dark:bg-slate-950 p-4 rounded-lg shadow flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{branch.name}</h3>
                  <p className="text-sm text-muted-foreground">Code: {branch.code || 'N/A'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleEditBranch(branch)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteBranch(branch.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {selectedCourseForBranches && branches.length === 0 && (
              <p className="text-sm text-muted-foreground">No branches found for this course.</p>
            )}
          </div>
        </div>
      )}

      {/* Years Tab */}
      {activeTab === 'years' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow space-y-4">
            <h2 className="text-xl font-semibold">Manage Academic Years</h2>

            <select
              value={selectedCourseForYears}
              onChange={(e) => {
                setSelectedCourseForYears(e.target.value);
                setYearForm({ year_number: '', label: '' });
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>

            <Input
              type="number"
              min={1}
              placeholder="Year Number (e.g. 1, 2, 3, 4)"
              value={yearForm.year_number}
              onChange={(e) => setYearForm({ ...yearForm, year_number: e.target.value })}
            />
            <Input
              placeholder="Label (optional, e.g. Year 2)"
              value={yearForm.label}
              onChange={(e) => setYearForm({ ...yearForm, label: e.target.value })}
            />

            <div className="flex gap-2">
              <Button onClick={() => (editingYear ? handleUpdateYear(editingYear) : handleCreateYear())}>
                {editingYear ? 'Update Year' : 'Add Year'}
              </Button>
              {editingYear && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingYear(null);
                    setYearForm({ year_number: '', label: '' });
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground italic font-medium">✨ Semesters (e.g., Year 1 to Sem 1 & 2) are generated automatically.</p>
          </div>

          <div className="grid gap-4">
            {years.map((year) => (
              <div key={year.id} className="bg-white dark:bg-slate-950 p-4 rounded-lg shadow flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Year {year.year_number}</h3>
                  <p className="text-sm text-muted-foreground">{year.label || 'No label'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleEditYear(year)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteYear(year.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {selectedCourseForYears && years.length === 0 && (
              <p className="text-sm text-muted-foreground">No academic years found for this course.</p>
            )}
          </div>
        </div>
      )}

      {/* Subjects Tab */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow space-y-4">
            <h2 className="text-xl font-semibold">Manage Subjects</h2>

            <select
              value={selectedCourseForSubjects}
              onChange={(e) => {
                setSelectedCourseForSubjects(e.target.value);
                setSelectedBranchForSubjects('');
                setSelectedYearForSubjects('');
                setSelectedSemesterForSubjects('');
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>

            <select
              value={selectedBranchForSubjects}
              onChange={(e) => {
                setSelectedBranchForSubjects(e.target.value);
                setSelectedYearForSubjects('');
                setSelectedSemesterForSubjects('');
              }}
              disabled={!selectedCourseForSubjects}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">Select Branch</option>
              {branchesForSubjects.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>

            <select
              value={selectedYearForSubjects}
              onChange={(e) => {
                setSelectedYearForSubjects(e.target.value);
                setSelectedSemesterForSubjects('');
              }}
              disabled={!selectedBranchForSubjects}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">Select Academic Year</option>
              {yearsForSubjects.map((year) => (
                <option key={year.id} value={year.id}>
                  Year {year.year_number} {year.label ? `(${year.label})` : ''}
                </option>
              ))}
            </select>

            <select
              value={selectedSemesterForSubjects}
              onChange={(e) => setSelectedSemesterForSubjects(e.target.value)}
              disabled={!selectedYearForSubjects}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="">Select Semester</option>
              {semestersForSubjects.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  Semester {semester.semester_number}
                </option>
              ))}
            </select>

            <Input
              placeholder="Subject Name"
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
            />
            <Input
              placeholder="Subject Code (optional)"
              value={subjectForm.code}
              onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
            />
            <Input
              placeholder="Description (optional)"
              value={subjectForm.description}
              onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
            />

            <div className="flex gap-2">
              <Button onClick={() => (editingSubject ? handleUpdateSubject(editingSubject) : handleCreateSubject())}>
                {editingSubject ? 'Update Subject' : 'Add Subject'}
              </Button>
              {editingSubject && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditingSubject(null);
                    setSubjectForm({ name: '', code: '', description: '' });
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4">
            {subjects.map((subject) => (
              <div key={subject.id} className="bg-white dark:bg-slate-950 p-4 rounded-lg shadow flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{subject.name}</h3>
                  <p className="text-sm text-muted-foreground">Code: {subject.code || 'N/A'}</p>
                  <p className="text-sm text-muted-foreground">{subject.description || 'No description'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleEditSubject(subject)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteSubject(subject.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {selectedSemesterForSubjects && subjects.length === 0 && (
              <p className="text-sm text-muted-foreground">No subjects found for this semester.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
