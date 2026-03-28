import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { hierarchyService } from '@/services/hierarchy.service';
import type { Course, Branch } from '@/types';

type Tab = 'courses' | 'branches';

export const HierarchyManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('courses');
  const [error, setError] = useState<string | null>(null);

  // Course state
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseForm, setCourseForm] = useState({ name: '', code: '' });
  const [editingCourse, setEditingCourse] = useState<string | null>(null);

  // Branch state
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchForm, setBranchForm] = useState({ course_id: '', name: '', code: '' });
  const [selectedCourse, setSelectedCourse] = useState<string>('');

  // Load courses
  const loadCourses = async () => {
    try {
      const data = await hierarchyService.getCourses();
      setCourses(data);
    } catch (err) {
      setError('Failed to load courses');
      console.error(err);
    }
  };

  // Load branches
  const loadBranches = async (courseId: string) => {
    try {
      const data = await hierarchyService.getBranchesByCourse(courseId);
      setBranches(data);
    } catch (err) {
      setError('Failed to load branches');
      console.error(err);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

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
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create course');
    }
  };

  const handleUpdateCourse = async (id: string) => {
    try {
      setError(null);
      await hierarchyService.updateCourse(id, courseForm);
      setCourseForm({ name: '', code: '' });
      setEditingCourse(null);
      await loadCourses();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update course');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (confirm('Delete this course?')) {
      try {
        setError(null);
        await hierarchyService.deleteCourse(id);
        await loadCourses();
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to delete course');
      }
    }
  };

  const handleEditCourse = (course: Course) => {
    setCourseForm({ name: course.name, code: course.code });
    setEditingCourse(course.id);
  };

  // Branch handlers
  const handleCreateBranch = async () => {
    try {
      setError(null);
      if (!branchForm.course_id || !branchForm.name) {
        setError('Course and name are required');
        return;
      }
      await hierarchyService.createBranch({
        course_id: branchForm.course_id,
        name: branchForm.name,
        code: branchForm.code || undefined,
      });
      setBranchForm({ course_id: '', name: '', code: '' });
      await loadBranches(branchForm.course_id);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create branch');
    }
  };

  const handleSelectCourseForBranch = async (courseId: string) => {
    setSelectedCourse(courseId);
    setBranchForm({ ...branchForm, course_id: courseId });
    await loadBranches(courseId);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Hierarchy Management</h1>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b">
        {(['courses', 'branches'] as Tab[]).map((tab) => (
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
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {editingCourse ? 'Update' : 'Add'}
                </Button>
                {editingCourse && (
                  <Button onClick={() => { setEditingCourse(null); setCourseForm({ name: '', code: '' }); }} className="bg-gray-600 hover:bg-gray-700">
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
                    <Button onClick={() => handleEditCourse(course)} className="bg-yellow-600 hover:bg-yellow-700 text-xs py-1 px-2">
                      Edit
                    </Button>
                    <Button onClick={() => handleDeleteCourse(course.id)} className="bg-red-600 hover:bg-red-700 text-xs py-1 px-2">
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
          <div>
            <label className="block text-sm font-medium mb-2">Select Course</label>
            <select
              value={selectedCourse}
              onChange={(e) => handleSelectCourseForBranch(e.target.value)}
              className="w-full border dark:border-gray-700 rounded px-3 py-2 bg-white dark:bg-slate-900 text-gray-900 dark:text-white"
            >
              <option value="">Choose a course...</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.code})
                </option>
              ))}
            </select>
          </div>

          {selectedCourse && (
            <>
              <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Add Branch</h2>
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
                  <Button onClick={handleCreateBranch} className="bg-blue-600 hover:bg-blue-700">
                    Add Branch
                  </Button>
                </div>
              </div>

              <div className="grid gap-4">
                {branches.map((branch) => (
                  <div key={branch.id} className="bg-white dark:bg-slate-950 p-4 rounded-lg shadow">
                    <h3 className="font-semibold">{branch.name}</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">Code: {branch.code || '-'}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
