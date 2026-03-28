import { QuestionRepository } from '../../quiz/repositories/question.repository';
import { StudentRepository } from '../../student/repositories/student.repository';
import { CacheService } from '../../../utils/cache';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../../../config';
import { db } from '../../../../db';
import { attempt_answers, attempts, questions, subjects } from '../../../../db/schema';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

function shuffleArray<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }

  return shuffled;
}

const aiAdaptiveQuestionSchema = z.object({
  question_text: z.string().min(10),
  option_a: z.string().min(1),
  option_b: z.string().min(1),
  option_c: z.string().min(1),
  option_d: z.string().min(1),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  explanation: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const aiAdaptivePayloadSchema = z.object({
  title: z.string().min(3),
  questions: z.array(aiAdaptiveQuestionSchema).min(1).max(60),
});

function parseJsonFromModelResponse(rawText: string) {
  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : rawText.trim();

  const startIndex = jsonCandidate.indexOf('{');
  const endIndex = jsonCandidate.lastIndexOf('}');

  if (startIndex < 0 || endIndex <= startIndex) {
    throw new Error('LLM did not return a valid JSON object');
  }

  const normalized = jsonCandidate.slice(startIndex, endIndex + 1);
  return JSON.parse(normalized);
}

function buildDifficultyDistribution(questionCount: number) {
  const easy = Math.max(1, Math.round(questionCount * 0.35));
  const medium = Math.max(1, Math.round(questionCount * 0.4));
  const hard = Math.max(1, questionCount - easy - medium);
  return { easy, medium, hard };
}

export class AdaptiveService {
  private questionRepository: QuestionRepository;
  private studentRepository: StudentRepository;

  constructor() {
    this.questionRepository = new QuestionRepository();
    this.studentRepository = new StudentRepository();
  }

  private getClient() {
    if (!config.GEMINI_API_KEY) {
      throw { status: 400, message: 'GEMINI_API_KEY is not configured on server' };
    }
    return new GoogleGenerativeAI(config.GEMINI_API_KEY);
  }

  private async getWeakSignals(studentId: string, subjectIds: string[]) {
    const subjectIdSet = [...new Set(subjectIds)];
    const masteryScores = await this.studentRepository.getMasteryScores(studentId);
    const weakMastery = masteryScores
      .filter((m: any) => subjectIdSet.includes(m.subject_id) && Number(m.skill_score || 0) < 60)
      .map((m: any) => ({
        subject_id: m.subject_id,
        subject_name: m.subject?.name || 'Unknown',
        skill_score: Number(m.skill_score || 0),
      }));

    const recentWrong = await db.select({
      question_text: questions.question_text,
      tags: questions.tags,
      subject_id: questions.subject_id,
      subject_name: subjects.name,
      difficulty: questions.difficulty,
    })
      .from(attempt_answers)
      .innerJoin(attempts, eq(attempt_answers.attempt_id, attempts.id))
      .innerJoin(questions, eq(attempt_answers.question_id, questions.id))
      .innerJoin(subjects, eq(questions.subject_id, subjects.id))
      .where(and(
        eq(attempts.student_id, studentId),
        eq(attempt_answers.is_correct, false),
        inArray(questions.subject_id, subjectIdSet)
      ))
      .orderBy(desc(attempt_answers.answered_at))
      .limit(40);

    const topicFrequency = new Map<string, number>();
    for (const row of recentWrong) {
      const tags = Array.isArray(row.tags) ? row.tags : [];
      for (const tag of tags) {
        if (!tag || typeof tag !== 'string') continue;
        topicFrequency.set(tag, (topicFrequency.get(tag) || 0) + 1);
      }
    }

    const weakTopics = [...topicFrequency.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([topic]) => topic);

    return { weakMastery, recentWrong, weakTopics };
  }

  async generatePersonalizedAiQuiz(studentId: string, subjectIds: string[], quizSize: number) {
    const uniqueSubjectIds = [...new Set(subjectIds)];
    if (uniqueSubjectIds.length === 0) {
      throw { status: 400, message: 'At least one subject is required' };
    }

    if (!config.GEMINI_API_KEY) {
      throw { status: 400, message: 'AI adaptive quiz is unavailable because GEMINI_API_KEY is not configured' };
    }

    const boundedQuizSize = Math.min(Math.max(quizSize, 5), 40);
    const { weakMastery, recentWrong, weakTopics } = await this.getWeakSignals(studentId, uniqueSubjectIds);
    const distribution = buildDifficultyDistribution(boundedQuizSize);

    const prompt = [
      'You are an adaptive quiz coach for undergraduate students.',
      'Generate a personalized MCQ set focused on weak concepts and frequent errors.',
      `Requested questions: ${boundedQuizSize}`,
      `Difficulty mix: easy=${distribution.easy}, medium=${distribution.medium}, hard=${distribution.hard}`,
      `Weak mastery subjects: ${JSON.stringify(weakMastery)}`,
      `Weak concepts from recent mistakes: ${JSON.stringify(weakTopics)}`,
      `Recent wrong-question signals: ${JSON.stringify(recentWrong.map((item) => ({ subject: item.subject_name, difficulty: item.difficulty, tags: item.tags })).slice(0, 20))}`,
      'Return strict JSON with keys:',
      '{"title": string, "questions": [{"question_text": string, "option_a": string, "option_b": string, "option_c": string, "option_d": string, "correct_option": "A|B|C|D", "difficulty": "easy|medium|hard", "explanation": string, "tags": string[]}] }',
      'Formatting rule for code questions: if question includes code, use fenced markdown with language tag, e.g. ```c ... ```.',
      'No extra text. JSON only.',
    ].join('\n');

    const client = this.getClient();
    const model = client.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = aiAdaptivePayloadSchema.parse(parseJsonFromModelResponse(text));

    return {
      title: parsed.title,
      description: 'AI-personalized quiz generated from your weak concepts and recent mistakes',
      questions: parsed.questions.slice(0, boundedQuizSize).map((question, index) => ({
        id: `ai-${studentId}-${Date.now()}-${index}`,
        quiz_id: 'adaptive_ai',
        subject_id: uniqueSubjectIds[0],
        question_text: question.question_text,
        option_a: question.option_a,
        option_b: question.option_b,
        option_c: question.option_c,
        option_d: question.option_d,
        correct_option: question.correct_option,
        difficulty: question.difficulty,
        tags: question.tags || weakTopics.slice(0, 3),
        explanation: question.explanation,
      })),
      metadata: {
        avgScore: weakMastery.length > 0 ? Math.round(weakMastery.reduce((acc, current) => acc + current.skill_score, 0) / weakMastery.length) : 50,
        distribution,
        wrongQuestionsIncluded: recentWrong.length,
        mode: 'ai_weak_concepts',
        weak_topics: weakTopics,
      },
    };
  }

  async generatePersonalizedQuiz(studentId: string, subjectIds: string[], quizSize: number) {
    const uniqueSubjectIds = [...new Set(subjectIds)];
    if (uniqueSubjectIds.length === 0) {
      throw { status: 400, message: 'At least one subject is required' };
    }

    const cacheKey = `mastery:${studentId}`;
    let masteryScores = await CacheService.get<any[]>(cacheKey);

    if (!masteryScores) {
      masteryScores = await this.studentRepository.getMasteryScores(studentId);
      await CacheService.set(cacheKey, masteryScores, 300);
    }

    const subjectIdSet = new Set(uniqueSubjectIds);
    const relevantMastery = masteryScores.filter((mastery: any) => subjectIdSet.has(mastery.subject_id));
    const avgScore = relevantMastery.length > 0
      ? relevantMastery.reduce((acc: number, current: any) => acc + current.skill_score, 0) / relevantMastery.length
      : 50;

    let distribution = { easy: 0.2, medium: 0.6, hard: 0.2 };

    if (avgScore <= 40) {
      distribution = { easy: 0.7, medium: 0.2, hard: 0.1 };
    } else if (avgScore > 70) {
      distribution = { easy: 0.1, medium: 0.2, hard: 0.7 };
    }

    const wrongCount = Math.floor(quizSize * 0.2);
    const mainCount = quizSize - wrongCount;

    const wrongResults = await this.questionRepository.getWrongQuestions(studentId, uniqueSubjectIds, wrongCount);
    const wrongQuestions = wrongResults.map((result: any) => result.question);
    const excludedIds = wrongQuestions.map((question: any) => question.id);

    const easyCount = Math.round(mainCount * distribution.easy);
    const mediumCount = Math.round(mainCount * distribution.medium);
    const hardCount = Math.max(mainCount - easyCount - mediumCount, 0);

    const [easyQuestions, mediumQuestions, hardQuestions] = await Promise.all([
      this.questionRepository.getQuestionsByDifficulty(uniqueSubjectIds, 'easy', easyCount, excludedIds),
      this.questionRepository.getQuestionsByDifficulty(uniqueSubjectIds, 'medium', mediumCount, excludedIds),
      this.questionRepository.getQuestionsByDifficulty(uniqueSubjectIds, 'hard', hardCount, excludedIds),
    ]);

    const questions = shuffleArray([
      ...wrongQuestions,
      ...easyQuestions,
      ...mediumQuestions,
      ...hardQuestions,
    ]).slice(0, quizSize);

    return {
      title: `Personalized Quiz - ${new Date().toLocaleDateString()}`,
      description: 'Automatically generated based on your performance history',
      questions,
      metadata: {
        avgScore,
        distribution,
        wrongQuestionsIncluded: wrongQuestions.length,
      },
    };
  }
}
