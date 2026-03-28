import { StudentRepository } from '../repositories/student.repository';

export class StudentService {
  private studentRepository: StudentRepository;

  constructor() {
    this.studentRepository = new StudentRepository();
  }

  async getProfile(studentId: string): Promise<any> {
    const profile = await this.studentRepository.getProfile(studentId);
    if (!profile) {
      throw { status: 404, message: 'Student profile not found' };
    }
    return profile;
  }

  async getDashboard(studentId: string): Promise<any> {
    const profile = await this.getProfile(studentId);
    
    // Fetch mastery, attempts, and subjects in parallel
    // Use defaults to avoid crashes if profile fields are missing
    const courseId = profile.course_id || '';
    const branchId = profile.branch_id || '';
    const semester = profile.semester || 1;

    const [mastery, attempts, subjects] = await Promise.all([
      this.studentRepository.getMasteryScores(studentId),
      this.studentRepository.getRecentAttempts(studentId),
      courseId && branchId ? this.studentRepository.getSubjects(courseId, branchId, semester) : Promise.resolve([])
    ]);

    // Map mastery scores to match frontend interface (SubjectMastery)
    const mappedMastery = mastery.map((m: any) => {
      const attempted = m.questions_attempted || 0;
      const correct = m.questions_correct || 0;
      // Use accuracy as the primary 'real' value for students
      const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;
      
      return {
        subject_id: m.subject_id,
        subject_name: m.subject?.name || 'Unknown Subject',
        mastery_score: Math.round(accuracy), // Actual academic progress
        skill_score: m.skill_score || 0, // AI skill level
        total_attempts: attempted,
        correct_count: correct,
      };
    });

    // Identify weak subjects (skill score < 40)
    const weakSubjects = mappedMastery.filter((m: any) => m.mastery_score < 40);

    return {
      profile,
      mastery: mappedMastery,
      recentAttempts: attempts.map((a: any) => ({
        id: a.id,
        quiz_id: a.quiz_id,
        quiz_title: a.quiz?.title || 'Unknown Quiz',
        score: a.score,
        total: a.quiz?.total_questions || 0,
        status: a.status,
        created_at: a.started_at,
      })),
      subjects,
      weakSubjects,
    };
  }

  async getSubjects(studentId: string): Promise<any[]> {
    const profile = await this.getProfile(studentId);
    if (!profile.course_id || !profile.branch_id || !profile.semester) {
      return [];
    }
    return await this.studentRepository.getSubjects(
      profile.course_id, 
      profile.branch_id, 
      profile.semester
    );
  }

  async updateProfile(studentId: string, data: any): Promise<any> {
    return await this.studentRepository.updateProfile(studentId, data);
  }
}
