import { api } from '@/lib/axios';

export const hierarchyService = {
  // Course operations
  async createCourse(data: { name: string; code: string }) {
    const response = await api.post('/instructors/courses', data);
    return response.data.data;
  },

  async getCourses() {
    const response = await api.get('/instructors/courses');
    return response.data.data;
  },

  async getCourseById(courseId: string) {
    const response = await api.get(`/instructors/courses/${courseId}`);
    return response.data.data;
  },

  async updateCourse(courseId: string, data: Partial<{ name: string; code: string }>) {
    const response = await api.put(`/instructors/courses/${courseId}`, data);
    return response.data.data;
  },

  async deleteCourse(courseId: string) {
    await api.delete(`/instructors/courses/${courseId}`);
  },

  // Branch operations
  async createBranch(data: { course_id: string; name: string; code?: string }) {
    const response = await api.post('/instructors/branches', data);
    return response.data.data;
  },

  async getBranchesByCourse(courseId: string) {
    const response = await api.get(`/instructors/courses/${courseId}/branches`);
    return response.data.data;
  },

  async updateBranch(branchId: string, data: Partial<{ name: string; code: string }>) {
    const response = await api.put(`/instructors/branches/${branchId}`, data);
    return response.data.data;
  },

  async deleteBranch(branchId: string) {
    await api.delete(`/instructors/branches/${branchId}`);
  },

  // Academic Year operations
  async createAcademicYear(data: { course_id: string; year_number: number; label?: string; branch_id?: string }) {
    const response = await api.post('/instructors/academic-years', data);
    return response.data.data;
  },

  async getAcademicYears(courseId?: string) {
    const response = await api.get('/instructors/academic-years', {
      params: { courseId },
    });
    return response.data.data;
  },

  async updateAcademicYear(yearId: string, data: Partial<{ year_number: number; label: string }>) {
    const response = await api.put(`/instructors/academic-years/${yearId}`, data);
    return response.data.data;
  },

  async deleteAcademicYear(yearId: string) {
    await api.delete(`/instructors/academic-years/${yearId}`);
  },

  // Semester operations (Static/Virtual)
  async getSemesters(courseId?: string, yearId?: string) {
    const response = await api.get('/instructors/semesters', {
      params: { courseId, yearId },
    });
    return response.data.data;
  },

  // Subject operations
  async createSubject(data: { course_id: string; branch_id: string; semester: number; name: string; code?: string; description?: string }) {
    const response = await api.post('/instructors/subjects', data);
    return response.data.data;
  },

  async getSubjectsBySemester(semester: string | number, courseId: string, branchId: string) {
    const response = await api.get(`/instructors/semesters/${semester}/subjects`, {
      params: { courseId, branchId }
    });
    return response.data.data;
  },

  async updateSubject(subjectId: string, data: Partial<{ name: string; code: string; description: string }>) {
    const response = await api.put(`/instructors/subjects/${subjectId}`, data);
    return response.data.data;
  },

  async deleteSubject(subjectId: string) {
    await api.delete(`/instructors/subjects/${subjectId}`);
  },
};
