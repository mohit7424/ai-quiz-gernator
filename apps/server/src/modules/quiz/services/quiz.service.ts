import { QuizRepository } from '../repositories/quiz.repository';

export class QuizService {
  private quizRepository: QuizRepository;

  constructor() {
    this.quizRepository = new QuizRepository();
  }

  async getQuizzes(filters: any): Promise<any[]> {
    return await this.quizRepository.findQuizzes(filters);
  }

  async getQuizById(quizId: string): Promise<any> {
    const quiz = await this.quizRepository.findQuizById(quizId);
    if (!quiz) {
      throw { status: 404, message: 'Quiz not found' };
    }
    return quiz;
  }

  async getQuizzesBySubject(subjectId: string): Promise<any[]> {
    return await this.quizRepository.findQuizzesBySubject(subjectId);
  }

  async createQuiz(data: any): Promise<any> {
    return await this.quizRepository.create(data);
  }
}
