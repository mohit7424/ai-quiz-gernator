import { db } from '../../../../db';
import { questions, quizzes } from '../../../../db/schema';
import { and, desc, eq, isNull, or, sql } from 'drizzle-orm';
import { getCorrectOptionValue } from '../../../utils/answer';

type QuestionBankFilters = {
  courseId?: string;
  branchId?: string;
  semester?: number;
  subjectId?: string;
};

type UpdateQuestionInput = {
  question_text?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string | null;
  option_d?: string | null;
  correct_option?: 'A' | 'B' | 'C' | 'D';
  difficulty?: 'easy' | 'medium' | 'hard';
  explanation?: string | null;
  images?: string[];
};

type CreateQuizFromBankInput = {
  sourceQuestionBankId: string;
  title: string;
  questionCount: number;
  timeLimitMinutes: number;
  totalMarks: number;
  createdBy: string;
  courseId: string;
  branchId?: string;
  semester?: number;
};

type HierarchyQuestionFilters = {
  courseId?: string;
  branchId?: string;
  semester?: number;
  subjectId?: string;
};

type CreateQuizFromHierarchyInput = {
  title: string;
  questionCount: number;
  timeLimitMinutes: number;
  totalMarks: number;
  createdBy: string;
  assignmentCourseId: string;
  assignmentBranchId?: string;
  assignmentSemester?: number;
  sourceCourseId: string;
  sourceBranchId?: string;
  sourceSemester?: number;
  sourceSubjectId?: string;
  role?: string;
};

export class QuestionBankService {
  private buildCascadeConditions(filters: HierarchyQuestionFilters) {
    const conditions: any[] = [];

    if (filters.courseId) {
      conditions.push(eq(questions.course_id, filters.courseId));
    }

    if (filters.branchId) {
      conditions.push(or(eq(questions.branch_id, filters.branchId), isNull(questions.branch_id)));
    }

    if (filters.semester) {
      conditions.push(or(eq(questions.semester, filters.semester), isNull(questions.semester)));
    }

    if (filters.subjectId) {
      conditions.push(eq(questions.subject_id, filters.subjectId));
    }

    return conditions;
  }

  async getQuestionBanks(filters: QuestionBankFilters, userId?: string, role?: string): Promise<any[]> {
    const conditions = [eq(quizzes.type, 'question_bank')];

    if (filters.courseId) conditions.push(eq(quizzes.course_id, filters.courseId));
    if (filters.branchId) conditions.push(eq(quizzes.branch_id, filters.branchId));
    if (filters.semester) conditions.push(eq(quizzes.semester, filters.semester));
    if (filters.subjectId) conditions.push(eq(quizzes.subject_id, filters.subjectId));

    if (role === 'instructor' && userId) {
      conditions.push(eq(quizzes.created_by, userId));
    }

    return await db.query.quizzes.findMany({
      where: and(...conditions),
      with: {
        subject: true,
      } as any,
      orderBy: [desc(quizzes.created_at)],
    });
  }

  async getQuestionsByHierarchy(filters: HierarchyQuestionFilters, userId?: string, role?: string): Promise<any[]> {
    const conditions: any[] = [
      eq(quizzes.type, 'question_bank'),
      eq(questions.archived, false),
      ...this.buildCascadeConditions(filters),
    ];

    if (role === 'instructor' && userId) {
      conditions.push(eq(quizzes.created_by, userId));
    }

    const rows = await db.select({
      id: questions.id,
      quiz_id: questions.quiz_id,
      question_text: questions.question_text,
      option_a: questions.option_a,
      option_b: questions.option_b,
      option_c: questions.option_c,
      option_d: questions.option_d,
      correct_option: questions.correct_option,
      difficulty: questions.difficulty,
      images: questions.images,
      explanation: questions.explanation,
      archived: questions.archived,
      created_at: questions.created_at,
      source_quiz_title: quizzes.title,
      source_course_id: questions.course_id,
      source_branch_id: questions.branch_id,
      source_semester: questions.semester,
      source_subject_id: questions.subject_id,
    })
      .from(questions)
      .innerJoin(quizzes, eq(questions.quiz_id, quizzes.id))
      .where(and(...conditions))
      .orderBy(desc(questions.created_at));

    return rows;
  }

  async getQuestionsByQuestionBank(questionBankId: string, userId?: string, role?: string): Promise<any[]> {
    const bankConditions = [eq(quizzes.id, questionBankId), eq(quizzes.type, 'question_bank')];

    if (role === 'instructor' && userId) {
      bankConditions.push(eq(quizzes.created_by, userId));
    }

    const questionBank = await db.query.quizzes.findFirst({ where: and(...bankConditions) });
    if (!questionBank) {
      throw { status: 404, message: 'Question bank not found' };
    }

    return await db.query.questions.findMany({
      where: and(eq(questions.quiz_id, questionBankId), eq(questions.archived, false)),
      orderBy: [desc(questions.created_at)],
    });
  }

  async updateQuestion(questionId: string, payload: UpdateQuestionInput, userId?: string, role?: string): Promise<any> {
    const [existing] = await db.select({
      questionId: questions.id,
      quizId: questions.quiz_id,
      quizType: quizzes.type,
      createdBy: quizzes.created_by,
      optionA: questions.option_a,
      optionB: questions.option_b,
      optionC: questions.option_c,
      optionD: questions.option_d,
      correctOption: questions.correct_option,
    })
      .from(questions)
      .innerJoin(quizzes, eq(questions.quiz_id, quizzes.id))
      .where(eq(questions.id, questionId))
      .limit(1);

    if (!existing || existing.quizType !== 'question_bank') {
      throw { status: 404, message: 'Question not found in question bank' };
    }

    if (role === 'instructor' && userId && existing.createdBy !== userId) {
      throw { status: 403, message: 'You can only manage your own question bank questions' };
    }

    const resolvedOptionA = payload.option_a?.trim() ?? existing.optionA;
    const resolvedOptionB = payload.option_b?.trim() ?? existing.optionB;
    const resolvedOptionC = payload.option_c === undefined ? existing.optionC : (payload.option_c?.trim() || null);
    const resolvedOptionD = payload.option_d === undefined ? existing.optionD : (payload.option_d?.trim() || null);
    const resolvedCorrectOption = payload.correct_option ?? existing.correctOption;
    const resolvedCorrectValue = getCorrectOptionValue({
      option_a: resolvedOptionA,
      option_b: resolvedOptionB,
      option_c: resolvedOptionC,
      option_d: resolvedOptionD,
    }, resolvedCorrectOption);

    const [updated] = await db.update(questions)
      .set({
        ...payload,
        question_text: payload.question_text?.trim(),
        option_a: payload.option_a === undefined ? undefined : resolvedOptionA,
        option_b: payload.option_b === undefined ? undefined : resolvedOptionB,
        option_c: payload.option_c === undefined ? undefined : resolvedOptionC,
        option_d: payload.option_d === undefined ? undefined : resolvedOptionD,
        correct_option_value: resolvedCorrectValue,
        explanation: payload.explanation === undefined ? undefined : (payload.explanation?.trim() || null),
        images: payload.images === undefined ? undefined : payload.images,
      })
      .where(eq(questions.id, questionId))
      .returning();

    return updated;
  }

  async archiveQuestion(questionId: string, userId?: string, role?: string): Promise<{ archived?: boolean; alreadyArchived?: boolean }> {
    const [existing] = await db.select({
      questionId: questions.id,
      quizId: questions.quiz_id,
      quizType: quizzes.type,
      createdBy: quizzes.created_by,
      archived: questions.archived,
    })
      .from(questions)
      .innerJoin(quizzes, eq(questions.quiz_id, quizzes.id))
      .where(eq(questions.id, questionId))
      .limit(1);

    if (!existing || existing.quizType !== 'question_bank') {
      throw { status: 404, message: 'Question not found in question bank' };
    }

    if (role === 'instructor' && userId && existing.createdBy !== userId) {
      throw { status: 403, message: 'You can only manage your own question bank questions' };
    }

    if (existing.archived) {
      return { alreadyArchived: true };
    }

    await db.transaction(async (tx) => {
      await tx.update(questions).set({ archived: true }).where(eq(questions.id, questionId));
      await tx.update(quizzes)
        .set({ total_questions: sql`greatest(${quizzes.total_questions} - 1, 0)` })
        .where(eq(quizzes.id, existing.quizId));
    });

    return { archived: true };
  }

  async createPracticeQuizFromQuestionBank(input: CreateQuizFromBankInput): Promise<any> {
    if (!input.title.trim()) {
      throw { status: 400, message: 'Quiz title is required' };
    }

    if (!input.courseId) {
      throw { status: 400, message: 'course_id is required' };
    }

    if (!input.branchId && input.semester) {
      throw { status: 400, message: 'branch_id is required when semester is provided' };
    }

    const sourceBank = await db.query.quizzes.findFirst({
      where: and(eq(quizzes.id, input.sourceQuestionBankId), eq(quizzes.type, 'question_bank')),
      with: { subject: true } as any,
    });

    if (!sourceBank) {
      throw { status: 404, message: 'Source question bank not found' };
    }

    const availableQuestions = await db.query.questions.findMany({
      where: and(eq(questions.quiz_id, sourceBank.id), eq(questions.archived, false)),
      orderBy: [sql`random()`],
      limit: Math.max(1, Math.min(input.questionCount, 200)),
    });

    if (availableQuestions.length === 0) {
      throw { status: 400, message: 'Source question bank has no active questions' };
    }

    const [createdQuiz] = await db.insert(quizzes).values({
      title: input.title.trim(),
      type: 'practice',
      subject_id: sourceBank.subject_id,
      course_id: input.courseId,
      branch_id: input.branchId || null,
      semester: input.semester || null,
      total_questions: availableQuestions.length,
      created_by: input.createdBy,
      metadata: {
        source_question_bank_id: sourceBank.id,
        source_question_bank_title: sourceBank.title,
        assignment_scope: {
          course_id: input.courseId,
          branch_id: input.branchId || null,
          semester: input.semester || null,
        },
        time_limit_minutes: input.timeLimitMinutes,
        total_marks: input.totalMarks,
      },
    }).returning();

    await db.insert(questions).values(
      availableQuestions.map((item) => ({
        quiz_id: createdQuiz.id,
        subject_id: item.subject_id,
        course_id: input.courseId,
        branch_id: input.branchId || null,
        semester: input.semester || null,
        question_text: item.question_text,
        option_a: item.option_a,
        option_b: item.option_b,
        option_c: item.option_c,
        option_d: item.option_d,
        correct_option: item.correct_option,
        correct_option_value: item.correct_option_value || getCorrectOptionValue(item as any, item.correct_option),
        difficulty: item.difficulty,
        images: item.images,
        tags: item.tags,
        explanation: item.explanation,
      }))
    );

    return createdQuiz;
  }

  async createPracticeQuizFromHierarchy(input: CreateQuizFromHierarchyInput): Promise<any> {
    if (!input.title.trim()) {
      throw { status: 400, message: 'Quiz title is required' };
    }

    if (!input.assignmentCourseId) {
      throw { status: 400, message: 'assignment course_id is required' };
    }

    if (!input.sourceCourseId) {
      throw { status: 400, message: 'source course_id is required' };
    }

    if (!input.assignmentBranchId && input.assignmentSemester) {
      throw { status: 400, message: 'branch_id is required when assignment semester is provided' };
    }

    if (!input.sourceBranchId && input.sourceSemester) {
      throw { status: 400, message: 'source branch_id is required when source semester is provided' };
    }

    const sourceConditions: any[] = [
      eq(quizzes.type, 'question_bank'),
      eq(questions.archived, false),
      ...this.buildCascadeConditions({
        courseId: input.sourceCourseId,
        branchId: input.sourceBranchId,
        semester: input.sourceSemester,
        subjectId: input.sourceSubjectId,
      }),
    ];

    if (input.role === 'instructor') {
      sourceConditions.push(eq(quizzes.created_by, input.createdBy));
    }

    const selectedRows = await db.select({
      question: questions,
    })
      .from(questions)
      .innerJoin(quizzes, eq(questions.quiz_id, quizzes.id))
      .where(and(...sourceConditions))
      .orderBy(sql`random()`)
      .limit(Math.max(1, Math.min(input.questionCount, 200)));

    const selectedQuestions = selectedRows.map((row) => row.question);

    if (selectedQuestions.length === 0) {
      throw { status: 400, message: 'No questions found for selected hierarchy filters' };
    }

    const [createdQuiz] = await db.insert(quizzes).values({
      title: input.title.trim(),
      type: 'practice',
      subject_id: input.sourceSubjectId || null,
      course_id: input.assignmentCourseId,
      branch_id: input.assignmentBranchId || null,
      semester: input.assignmentSemester || null,
      total_questions: selectedQuestions.length,
      created_by: input.createdBy,
      metadata: {
        source_mode: 'hierarchy_pool',
        source_filters: {
          course_id: input.sourceCourseId,
          branch_id: input.sourceBranchId || null,
          semester: input.sourceSemester || null,
          subject_id: input.sourceSubjectId || null,
        },
        assignment_scope: {
          course_id: input.assignmentCourseId,
          branch_id: input.assignmentBranchId || null,
          semester: input.assignmentSemester || null,
        },
        time_limit_minutes: input.timeLimitMinutes,
        total_marks: input.totalMarks,
      },
    }).returning();

    await db.insert(questions).values(
      selectedQuestions.map((item) => ({
        quiz_id: createdQuiz.id,
        subject_id: item.subject_id,
        course_id: input.assignmentCourseId,
        branch_id: input.assignmentBranchId || null,
        semester: input.assignmentSemester || null,
        question_text: item.question_text,
        option_a: item.option_a,
        option_b: item.option_b,
        option_c: item.option_c,
        option_d: item.option_d,
        correct_option: item.correct_option,
        correct_option_value: item.correct_option_value || getCorrectOptionValue(item as any, item.correct_option),
        difficulty: item.difficulty,
        images: item.images,
        tags: item.tags,
        explanation: item.explanation,
      }))
    );

    return createdQuiz;
  }

  buildScopeLabel(courseName: string, branchName?: string | null, semester?: number | null) {
    if (!branchName && !semester) {
      return `${courseName} / All Branches / All Semesters`;
    }

    if (branchName && !semester) {
      return `${courseName} / ${branchName} / All Semesters`;
    }

    return `${courseName} / ${branchName || 'All Branches'} / Semester ${semester}`;
  }
}
