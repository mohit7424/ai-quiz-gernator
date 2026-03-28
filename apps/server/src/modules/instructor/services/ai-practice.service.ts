import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '../../../../db';
import { questions, quizzes, subjects } from '../../../../db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { config } from '../../../config';
import fs from 'fs/promises';
import { PDFParse } from 'pdf-parse';
import { z } from 'zod';
import { getCorrectOptionValue } from '../../../utils/answer';

const difficultySchema = z.enum(['easy', 'medium', 'hard']);

const generatedQuestionSchema = z.object({
  question_text: z.string().min(10),
  option_a: z.string().min(1),
  option_b: z.string().min(1),
  option_c: z.string().min(1),
  option_d: z.string().min(1),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  difficulty: difficultySchema,
  explanation: z.string().min(1).optional(),
});

const generatedPayloadSchema = z.object({
  title: z.string().min(3).max(255),
  questions: z.array(generatedQuestionSchema).min(1).max(50),
});

type Difficulty = z.infer<typeof difficultySchema>;

type GeneratePracticeInput = {
  subjectId: string;
  createdBy: string;
  title?: string;
  questionCount: number;
  timeLimitMinutes: number;
  instructions?: string;
};

type GenerateFromNotesInput = GeneratePracticeInput & {
  filePath: string;
  originalFilename: string;
};

type NotesChunk = {
  id: string;
  text: string;
  terms: string[];
};

const RETRIEVAL_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'been', 'have', 'has', 'had',
  'you', 'your', 'their', 'there', 'they', 'them', 'into', 'about', 'after', 'before', 'during', 'which',
  'when', 'where', 'what', 'why', 'how', 'will', 'would', 'could', 'should', 'can', 'may', 'might', 'must',
  'not', 'but', 'then', 'than', 'also', 'such', 'each', 'some', 'many', 'more', 'most', 'very', 'just',
  'over', 'under', 'between', 'through', 'while', 'because', 'using', 'used', 'use', 'these', 'those',
  'our', 'his', 'her', 'its', 'all', 'any', 'one', 'two', 'three', 'four', 'five', 'into', 'onto', 'upon',
  'quiz', 'question', 'questions', 'answer', 'answers', 'note', 'notes', 'topic', 'topics',
]);

type GenerateDirectQuizInput = GeneratePracticeInput & {
  totalMarks: number;
  assignmentCourseId: string;
  assignmentYearId?: string;
  assignmentBranchId?: string;
  assignmentSemester?: number;
};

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

function buildDifficultyDistribution(questionCount: number): Record<Difficulty, number> {
  const easy = Math.max(1, Math.round(questionCount * 0.35));
  const medium = Math.max(1, Math.round(questionCount * 0.4));
  const hard = Math.max(1, questionCount - easy - medium);

  const total = easy + medium + hard;
  if (total === questionCount) {
    return { easy, medium, hard };
  }

  // Keep exact total equal to requested count.
  return {
    easy,
    medium,
    hard: Math.max(1, hard + (questionCount - total)),
  };
}

function normalizeQuestionText(text: string) {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function tokenizeForRetrieval(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !RETRIEVAL_STOPWORDS.has(token));
}

function buildNotesChunks(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentences = normalized.split(/(?<=[.!?])\s+/).map((line) => line.trim()).filter(Boolean);
  const chunks: NotesChunk[] = [];
  let current = '';
  let chunkIndex = 1;

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > 900 && current.length > 0) {
      const terms = tokenizeForRetrieval(current);
      if (terms.length > 0) {
        chunks.push({ id: `C${chunkIndex}`, text: current, terms });
        chunkIndex += 1;
      }
      current = sentence;
      continue;
    }
    current = candidate;
  }

  if (current.length > 0) {
    const terms = tokenizeForRetrieval(current);
    if (terms.length > 0) {
      chunks.push({ id: `C${chunkIndex}`, text: current, terms });
    }
  }

  return chunks.slice(0, 120);
}

function getTopTerms(chunks: NotesChunk[], limit = 24) {
  const freq = new Map<string, number>();
  for (const chunk of chunks) {
    for (const term of chunk.terms) {
      freq.set(term, (freq.get(term) || 0) + 1);
    }
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term]) => term);
}

function scoreChunkAgainstQuery(chunk: NotesChunk, queryTerms: string[]) {
  const termSet = new Set(chunk.terms);
  let score = 0;
  for (const term of queryTerms) {
    if (termSet.has(term)) score += 1;
  }
  return score / Math.max(1, Math.sqrt(chunk.terms.length));
}

function retrieveTopChunks(chunks: NotesChunk[], queryTerms: string[], limit: number) {
  const scored = chunks
    .map((chunk) => ({ chunk, score: scoreChunkAgainstQuery(chunk, queryTerms) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.chunk);

  if (scored.length > 0) {
    return scored;
  }

  return chunks.slice(0, limit);
}

function buildGroundingVocabulary(chunks: NotesChunk[]) {
  const vocabulary = new Set<string>();
  for (const chunk of chunks) {
    for (const term of chunk.terms) {
      vocabulary.add(term);
    }
  }
  return vocabulary;
}

function groundingScore(questionText: string, vocabulary: Set<string>) {
  const terms = tokenizeForRetrieval(questionText);
  if (terms.length === 0) return 0;
  let overlap = 0;
  for (const term of terms) {
    if (vocabulary.has(term)) overlap += 1;
  }
  return overlap / terms.length;
}

export class AiPracticeService {
  private getClient() {
    if (!config.GEMINI_API_KEY) {
      throw { status: 400, message: 'GEMINI_API_KEY is not configured on server' };
    }
    return new GoogleGenerativeAI(config.GEMINI_API_KEY);
  }

  private async getSubjectById(subjectId: string) {
    const subject = await db.query.subjects.findFirst({ where: eq(subjects.id, subjectId) });
    if (!subject) {
      throw { status: 404, message: 'Subject not found' };
    }
    return subject;
  }

  private async generateQuestionsWithPrompt(prompt: string) {
    const client = this.getClient();
    const model = client.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseJsonFromModelResponse(text);
    return generatedPayloadSchema.parse(parsed);
  }

  private async persistPracticeSet(params: {
    subject: Awaited<ReturnType<AiPracticeService['getSubjectById']>>;
    createdBy: string;
    source: 'subject_prompt' | 'notes_pdf';
    timeLimitMinutes: number;
    title: string;
    questionsList: z.infer<typeof generatedQuestionSchema>[];
    notesFilename?: string;
  }) {
    const { subject, createdBy, source, timeLimitMinutes, title, questionsList, notesFilename } = params;
    let quiz = await db.query.quizzes.findFirst({
      where: and(eq(quizzes.subject_id, subject.id), eq(quizzes.title, title), eq(quizzes.type, 'question_bank')),
    });

    if (!quiz) {
      const [created] = await db.insert(quizzes).values({
        title,
        subject_id: subject.id,
        course_id: subject.course_id,
        branch_id: subject.branch_id,
        semester: subject.semester,
        created_by: createdBy,
        type: 'question_bank',
        visibility: 'course_only',
        total_questions: 0,
        metadata: {
          source,
          time_limit_minutes: timeLimitMinutes,
          generated_at: new Date().toISOString(),
          ...(notesFilename ? { notes_filename: notesFilename } : {}),
        },
      }).returning();

      quiz = created;
    }

    const seenInBatch = new Set<string>();
    const uniqueQuestions: z.infer<typeof generatedQuestionSchema>[] = [];

    for (const item of questionsList) {
      const normalized = normalizeQuestionText(item.question_text);
      if (!normalized || seenInBatch.has(normalized)) {
        continue;
      }

      const [existing] = await db.select({ id: questions.id }).from(questions).where(and(
        eq(questions.subject_id, subject.id),
        sql`lower(regexp_replace(${questions.question_text}, '\\s+', ' ', 'g')) = ${normalized}`
      )).limit(1);

      if (existing) {
        continue;
      }

      seenInBatch.add(normalized);
      uniqueQuestions.push(item);
    }

    if (uniqueQuestions.length > 0) {
      await db.insert(questions).values(
        uniqueQuestions.map((item) => ({
          quiz_id: quiz.id,
          subject_id: subject.id,
          course_id: subject.course_id,
          branch_id: subject.branch_id,
          semester: subject.semester,
          question_text: item.question_text,
          option_a: item.option_a,
          option_b: item.option_b,
          option_c: item.option_c,
          option_d: item.option_d,
          correct_option: item.correct_option,
          correct_option_value: getCorrectOptionValue(item, item.correct_option),
          difficulty: item.difficulty,
          explanation: item.explanation ?? null,
        }))
      );

      await db.update(quizzes)
        .set({ total_questions: sql`${quizzes.total_questions} + ${uniqueQuestions.length}` })
        .where(eq(quizzes.id, quiz.id));
    }

    return {
      id: quiz.id,
      title: quiz.title,
      total_questions: uniqueQuestions.length,
      subject_id: subject.id,
      metadata: quiz.metadata,
      source,
    };
  }

  private async dedupeQuestionsForSubject(subjectId: string, questionsList: z.infer<typeof generatedQuestionSchema>[]) {
    const seenInBatch = new Set<string>();
    const uniqueQuestions: z.infer<typeof generatedQuestionSchema>[] = [];
    let duplicateCount = 0;

    for (const item of questionsList) {
      const normalized = normalizeQuestionText(item.question_text);
      if (!normalized || seenInBatch.has(normalized)) {
        duplicateCount += 1;
        continue;
      }

      const [existing] = await db.select({ id: questions.id }).from(questions).where(and(
        eq(questions.subject_id, subjectId),
        sql`lower(regexp_replace(${questions.question_text}, '\\s+', ' ', 'g')) = ${normalized}`
      )).limit(1);

      if (existing) {
        duplicateCount += 1;
        continue;
      }

      seenInBatch.add(normalized);
      uniqueQuestions.push(item);
    }

    return { uniqueQuestions, duplicateCount };
  }

  async generateBySubject(input: GeneratePracticeInput) {
    const subject = await this.getSubjectById(input.subjectId);
    const questionCount = Math.min(Math.max(input.questionCount, 5), 40);
    const distribution = buildDifficultyDistribution(questionCount);

    const prompt = [
      'You are an expert exam setter for undergraduate technical education.',
      'Generate objective MCQ practice questions and return JSON only.',
      `Subject: ${subject.name}`,
      `Subject code: ${subject.code || 'N/A'}`,
      `Target semester: ${subject.semester}`,
      `Requested number of questions: ${questionCount}`,
      `Difficulty distribution: easy=${distribution.easy}, medium=${distribution.medium}, hard=${distribution.hard}`,
      input.instructions?.trim() ? `Instructor instructions: ${input.instructions.trim()}` : '',
      'Formatting rule for code questions: if a question includes any code snippet, put the snippet inside markdown fenced code block using language tag (for example: ```c ... ``` or ```python ... ```).',
      'Do not use single backticks for multi-line code snippets. Preserve line breaks in question_text.',
      'Output strict JSON object with keys:',
      '{"title": string, "questions": [{"question_text": string, "option_a": string, "option_b": string, "option_c": string, "option_d": string, "correct_option": "A|B|C|D", "difficulty": "easy|medium|hard", "explanation": string}] }',
      'No markdown. No extra commentary. Keep options concise and unambiguous.',
    ].filter(Boolean).join('\n');

    const generated = await this.generateQuestionsWithPrompt(prompt);

    return await this.persistPracticeSet({
      subject,
      createdBy: input.createdBy,
      source: 'subject_prompt',
      timeLimitMinutes: input.timeLimitMinutes,
      title: input.title?.trim() || generated.title,
      questionsList: generated.questions.slice(0, questionCount),
    });
  }

  async generateByNotesPdf(input: GenerateFromNotesInput) {
    const subject = await this.getSubjectById(input.subjectId);
    const fileBuffer = await fs.readFile(input.filePath);
    const parser = new PDFParse({ data: new Uint8Array(fileBuffer) });
    const parsed = await parser.getText();
    await parser.destroy();

    const notesText = parsed.text?.replace(/\s+/g, ' ').trim() || '';
    if (!notesText) {
      throw { status: 400, message: 'Could not extract readable text from PDF notes' };
    }

    const chunks = buildNotesChunks(notesText);
    if (chunks.length === 0) {
      throw { status: 400, message: 'Could not build knowledge chunks from PDF notes' };
    }

    const questionCount = Math.min(Math.max(input.questionCount, 5), 40);
    const distribution = buildDifficultyDistribution(questionCount);

    const topTerms = getTopTerms(chunks, 30);
    const retrievalQuery = [subject.name, subject.code || '', ...topTerms.slice(0, 12)]
      .join(' ')
      .trim();

    const queryTerms = tokenizeForRetrieval(retrievalQuery);
    const maxChunks = Math.min(16, Math.max(8, Math.ceil(questionCount / 2)));
    const groundedChunks = retrieveTopChunks(chunks, queryTerms, maxChunks);
    const clippedNotes = groundedChunks
      .map((chunk) => `[${chunk.id}] ${chunk.text}`)
      .join('\n\n')
      .slice(0, 12000);

    const prompt = [
      'You are an expert instructor creating high-quality MCQs strictly from retrieved class notes context.',
      'Generate objective MCQ practice questions and return JSON only.',
      `Subject: ${subject.name}`,
      `Requested number of questions: ${questionCount}`,
      `Difficulty distribution: easy=${distribution.easy}, medium=${distribution.medium}, hard=${distribution.hard}`,
      input.instructions?.trim() ? `Instructor instructions: ${input.instructions.trim()}` : '',
      'Use ONLY the context below. Do not invent facts outside it.',
      'Questions must test concepts, formulas, definitions, and applications; avoid vague sentence-rewrite questions.',
      'Each question must have exactly 4 options and one correct option.',
      'Formatting rule for code questions: if a question includes any code snippet, put the snippet inside markdown fenced code block using language tag (for example: ```c ... ``` or ```python ... ```).',
      'Do not use single backticks for multi-line code snippets. Preserve line breaks in question_text.',
      'Explanations should be concise and conceptually correct.',
      'Retrieved notes context starts below:',
      clippedNotes,
      'Output strict JSON object with keys:',
      '{"title": string, "questions": [{"question_text": string, "option_a": string, "option_b": string, "option_c": string, "option_d": string, "correct_option": "A|B|C|D", "difficulty": "easy|medium|hard", "explanation": string}] }',
      'No markdown. No extra commentary.',
    ].filter(Boolean).join('\n\n');

    const generated = await this.generateQuestionsWithPrompt(prompt);
    const groundingVocabulary = buildGroundingVocabulary(groundedChunks);

    const rankedQuestions = generated.questions
      .map((item) => ({
        item,
        score: groundingScore(item.question_text, groundingVocabulary),
      }))
      .sort((a, b) => b.score - a.score);

    const groundedQuestions = rankedQuestions
      .filter((entry) => entry.score >= 0.2)
      .map((entry) => entry.item);

    const finalQuestions = (groundedQuestions.length >= Math.ceil(questionCount * 0.6)
      ? groundedQuestions
      : rankedQuestions.map((entry) => entry.item)
    ).slice(0, questionCount);

    if (finalQuestions.length === 0) {
      throw { status: 400, message: 'AI could not generate grounded questions from notes context' };
    }

    return await this.persistPracticeSet({
      subject,
      createdBy: input.createdBy,
      source: 'notes_pdf',
      timeLimitMinutes: input.timeLimitMinutes,
      title: input.title?.trim() || generated.title,
      questionsList: finalQuestions,
      notesFilename: input.originalFilename,
    });
  }

  async generateDirectPracticeQuiz(input: GenerateDirectQuizInput) {
    if (!input.assignmentCourseId) {
      throw { status: 400, message: 'assignment course_id is required' };
    }

    if (!input.assignmentBranchId && input.assignmentSemester) {
      throw { status: 400, message: 'assignment branch_id is required when assignment semester is provided' };
    }

    const subject = await this.getSubjectById(input.subjectId);
    const questionCount = Math.min(Math.max(input.questionCount, 5), 40);
    const distribution = buildDifficultyDistribution(questionCount);

    const prompt = [
      'You are an expert exam setter for undergraduate technical education.',
      'Generate objective MCQ practice questions and return JSON only.',
      `Subject: ${subject.name}`,
      `Subject code: ${subject.code || 'N/A'}`,
      `Target semester: ${subject.semester}`,
      `Requested number of questions: ${questionCount}`,
      `Difficulty distribution: easy=${distribution.easy}, medium=${distribution.medium}, hard=${distribution.hard}`,
      input.instructions?.trim() ? `Instructor instructions: ${input.instructions.trim()}` : '',
      'Formatting rule for code questions: if a question includes any code snippet, put the snippet inside markdown fenced code block using language tag (for example: ```c ... ``` or ```python ... ```).',
      'Do not use single backticks for multi-line code snippets. Preserve line breaks in question_text.',
      'Output strict JSON object with keys:',
      '{"title": string, "questions": [{"question_text": string, "option_a": string, "option_b": string, "option_c": string, "option_d": string, "correct_option": "A|B|C|D", "difficulty": "easy|medium|hard", "explanation": string}] }',
      'No markdown. No extra commentary. Keep options concise and unambiguous.',
    ].filter(Boolean).join('\n');

    const generated = await this.generateQuestionsWithPrompt(prompt);
    const title = input.title?.trim() || generated.title;
    const requestedQuestions = generated.questions.slice(0, questionCount);
    const { uniqueQuestions, duplicateCount } = await this.dedupeQuestionsForSubject(subject.id, requestedQuestions);

    if (uniqueQuestions.length === 0) {
      throw { status: 400, message: 'AI generated only duplicate questions for this subject. Please retry with different instructions.' };
    }

    const [quiz] = await db.insert(quizzes).values({
      title,
      type: 'practice',
      subject_id: subject.id,
      course_id: input.assignmentCourseId,
      branch_id: input.assignmentBranchId || null,
      semester: input.assignmentSemester || null,
      created_by: input.createdBy,
      total_questions: uniqueQuestions.length,
      metadata: {
        source: 'ai_direct_quiz',
        generated_at: new Date().toISOString(),
        time_limit_minutes: input.timeLimitMinutes,
        total_marks: input.totalMarks,
        assignment_scope: {
          course_id: input.assignmentCourseId,
          year_id: input.assignmentYearId || null,
          branch_id: input.assignmentBranchId || null,
          semester: input.assignmentSemester || null,
        },
      },
    }).returning();

    await db.insert(questions).values(
      uniqueQuestions.map((item) => ({
        quiz_id: quiz.id,
        subject_id: subject.id,
        course_id: input.assignmentCourseId,
        branch_id: input.assignmentBranchId || null,
        semester: input.assignmentSemester || null,
        question_text: item.question_text,
        option_a: item.option_a,
        option_b: item.option_b,
        option_c: item.option_c,
        option_d: item.option_d,
        correct_option: item.correct_option,
        correct_option_value: getCorrectOptionValue(item, item.correct_option),
        difficulty: item.difficulty,
        explanation: item.explanation ?? null,
      }))
    );

    return {
      id: quiz.id,
      title: quiz.title,
      total_questions: uniqueQuestions.length,
      duplicates_filtered: duplicateCount,
      subject_id: subject.id,
      source: 'ai_direct_quiz' as const,
    };
  }
}
