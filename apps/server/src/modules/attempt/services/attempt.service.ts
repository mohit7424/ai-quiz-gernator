import { AttemptRepository } from '../repositories/attempt.repository';
import { QuizRepository } from '../../quiz/repositories/quiz.repository';
import { CacheService } from '../../../utils/cache';
import { AnalysisService } from '../../analysis/services/analysis.service';
import logger from '../../../utils/logger';
import { getCorrectOptionValue, getOptionValueByLabel, normalizeAnswerValue } from '../../../utils/answer';

type OptionLabel = 'A' | 'B' | 'C' | 'D';

type ShufflePlan = {
  question_order: string[];
  option_order_by_question: Record<string, OptionLabel[]>;
};

const OPTION_LABELS: OptionLabel[] = ['A', 'B', 'C', 'D'];

function shuffleArray<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

export class AttemptService {
  private attemptRepository: AttemptRepository;
  private quizRepository: QuizRepository;
  private analysisService: AnalysisService;

  constructor() {
    this.attemptRepository = new AttemptRepository();
    this.quizRepository = new QuizRepository();
    this.analysisService = new AnalysisService();
  }

  private buildShufflePlan(questions: any[]): ShufflePlan {
    const questionOrder = shuffleArray(questions.map((question) => question.id));
    const optionOrderByQuestion: Record<string, OptionLabel[]> = {};

    for (const question of questions) {
      const available: OptionLabel[] = [];
      if (question.option_a) available.push('A');
      if (question.option_b) available.push('B');
      if (question.option_c) available.push('C');
      if (question.option_d) available.push('D');

      optionOrderByQuestion[question.id] = shuffleArray(available);
    }

    return {
      question_order: questionOrder,
      option_order_by_question: optionOrderByQuestion,
    };
  }

  private mapSubmittedToOriginalOption(questionId: string, selectedOption: string | null | undefined, attemptMetadata: any): string | null {
    if (!selectedOption) return null;

    const normalizedSelected = selectedOption.toUpperCase();
    const optionOrder = attemptMetadata?.shuffle_plan?.option_order_by_question?.[questionId] as OptionLabel[] | undefined;
    if (!Array.isArray(optionOrder) || optionOrder.length === 0) {
      return normalizedSelected;
    }

    const selectedIndex = OPTION_LABELS.indexOf(normalizedSelected as OptionLabel);
    if (selectedIndex < 0) {
      return normalizedSelected;
    }

    return optionOrder[selectedIndex] || normalizedSelected;
  }

  async startAttempt(studentId: string, quizId: string) {
    const quiz = await this.quizRepository.findQuizById(quizId);
    if (!quiz) {
      throw { status: 404, message: 'Quiz not found' };
    }
    if (quiz.type === 'question_bank') {
      throw { status: 400, message: 'Question bank cannot be attempted directly' };
    }

    const shufflePlan = this.buildShufflePlan(quiz.questions || []);

    return await this.attemptRepository.createAttempt({
      student_id: studentId,
      quiz_id: quizId,
      status: 'started',
      started_at: new Date(),
      metadata: {
        shuffle_plan: shufflePlan,
      },
    });
  }

  async submitAttempt(
    studentId: string,
    attemptId: string,
    answers: { question_id: string; selected_option?: string | null }[],
    mode: 'manual' | 'timeout' | 'anti_cheat' = 'manual',
    reason?: string
  ) {
    const attempt = await this.attemptRepository.getAttemptWithAnswers(attemptId);
    if (!attempt || attempt.student_id !== studentId) {
      throw { status: 404, message: 'Attempt not found' };
    }

    if (attempt.status === 'submitted') {
      throw { status: 400, message: 'Attempt already submitted' };
    }

    const quiz = await this.quizRepository.findQuizById(attempt.quiz_id) as any;
    const questions = quiz.questions || [];
    const questionMap = new Map(questions.map((question: any) => [question.id, question]));
    const seenQuestionIds = new Set<string>();

    const finishedAt = new Date();
    const duration = Math.floor((finishedAt.getTime() - new Date(attempt.started_at).getTime()) / 1000);
    const configuredTimeLimit = Number(quiz?.metadata?.time_limit_minutes || 0);
    const isTimeExceeded = configuredTimeLimit > 0 && duration > configuredTimeLimit * 60;
    const resolvedMode = mode === 'anti_cheat' ? 'anti_cheat' : (mode === 'timeout' || isTimeExceeded ? 'timeout' : 'manual');

    for (const answer of answers) {
      if (!questionMap.has(answer.question_id)) {
        throw { status: 400, message: 'Answer contains a question that does not belong to this quiz' };
      }

      if (seenQuestionIds.has(answer.question_id)) {
        throw { status: 400, message: 'Duplicate answers are not allowed' };
      }

      seenQuestionIds.add(answer.question_id);
    }

    const answerMap = new Map(answers.map((answer) => [answer.question_id, answer.selected_option ?? null]));
    const evaluatedAnswers = questions.map((question: any) => {
      const selectedOptionRaw = answerMap.get(question.id) ?? null;
      const selectedOption = this.mapSubmittedToOriginalOption(question.id, selectedOptionRaw, attempt.metadata);
      const selectedValue = getOptionValueByLabel(question, selectedOption);
      const expectedValue = normalizeAnswerValue(question.correct_option_value)
        || normalizeAnswerValue(getCorrectOptionValue(question, question.correct_option));
      const normalizedSelectedValue = normalizeAnswerValue(selectedValue);

      const isCorrect = normalizedSelectedValue && expectedValue
        ? normalizedSelectedValue === expectedValue
        : (selectedOption ? question.correct_option === selectedOption : false);

      return {
        question_id: question.id,
        question_text: question.question_text,
        selected_option: selectedOption,
        selected_answer_text: selectedValue || null,
        correct_option: question.correct_option,
        correct_answer_text: getOptionValueByLabel(question, question.correct_option) || null,
        explanation: question.explanation || null,
        is_correct: isCorrect,
      };
    });

    const score = evaluatedAnswers.reduce((total, answer) => {
      return total + (answer.is_correct ? 1 : 0);
    }, 0);

    const gradedAnswers = evaluatedAnswers.map((answer) => {
      return {
        attempt_id: attemptId,
        question_id: answer.question_id,
        selected_option: answer.selected_option,
        is_correct: resolvedMode === 'anti_cheat' ? null : answer.is_correct,
        marks: resolvedMode === 'anti_cheat' ? 0 : (answer.is_correct ? 1 : 0),
      };
    });

    await this.attemptRepository.createAttemptAnswers(gradedAnswers);

    await this.attemptRepository.updateAttempt(attemptId, {
      status: resolvedMode === 'anti_cheat' ? 'failed' : 'submitted',
      finished_at: finishedAt,
      score: resolvedMode === 'anti_cheat' ? 0 : score,
      duration_seconds: duration,
      metadata: {
        ...attempt.metadata,
        submission_mode: resolvedMode,
        ...(resolvedMode === 'anti_cheat' ? { fail_reason: reason || 'Focus violation detected' } : {}),
        ...(resolvedMode === 'timeout' ? { timed_out: true } : {}),
      },
    });

    if (resolvedMode === 'anti_cheat') {
      return {
        score: 0,
        total: questions.length,
        status: 'failed',
        reason: reason || 'Focus violation detected',
      };
    }

    await CacheService.del(`mastery:${studentId}`);

    const masteryBySubject = new Map<string, { attempted: number; correct: number }>();

    for (const answer of gradedAnswers) {
      const question = questionMap.get(answer.question_id) as any;
      if (!question?.subject_id) {
        continue;
      }

      const subjectStats = masteryBySubject.get(question.subject_id) || { attempted: 0, correct: 0 };
      subjectStats.attempted += 1;
      subjectStats.correct += answer.is_correct === true ? 1 : 0;
      masteryBySubject.set(question.subject_id, subjectStats);
    }

    await this.attemptRepository.updateMasteryBatch(
      studentId,
      [...masteryBySubject.entries()].map(([subjectId, stats]) => ({
        subjectId,
        attempted: stats.attempted,
        correct: stats.correct,
      }))
    );

    await this.attemptRepository.updateQuestionStatsBatch(
      gradedAnswers.map((answer) => ({
        questionId: answer.question_id,
        isCorrect: answer.is_correct === true,
      }))
    );

    try {
      await this.analysisService.refreshStudentAnalysis(studentId);
    } catch (error) {
      logger.error(`Analysis refresh failed for student ${studentId}: ${error}`);
    }

    return {
      score,
      total: questions.length,
      status: 'submitted',
      mode: resolvedMode,
      mistakes: evaluatedAnswers
        .filter((answer) => !answer.is_correct)
        .map((answer) => ({
          question_id: answer.question_id,
          question_text: answer.question_text,
          selected_option: answer.selected_option,
          selected_answer_text: answer.selected_answer_text,
          correct_option: answer.correct_option,
          correct_answer_text: answer.correct_answer_text,
          explanation: answer.explanation,
        })),
    };
  }
}
