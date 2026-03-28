import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import * as fs from 'fs';
import { parse } from 'csv-parse';
import { db } from '../../server/db';
import { questions, quizzes, subjects, csv_import_jobs } from '../../server/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import dotenv from 'dotenv';
import path from 'path';
import { AiPracticeService } from '../../server/src/modules/instructor/services/ai-practice.service';
import { getCorrectOptionValue } from '../../server/src/utils/answer';

dotenv.config({ path: path.join(__dirname, '../../server/.env') });

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

type CsvColumnMapping = Partial<Record<
  'subject' | 'question_bank_title' | 'quiz_title' | 'question' | 'option_a' | 'option_b' | 'option_c' | 'option_d' | 'correct_option' | 'difficulty' | 'images' | 'explanation',
  string
>>;

type CsvImportJobData = {
  jobId: string;
  filePath: string;
  userId: string;
  subjectId: string;
  questionBankTitle: string;
  mapping?: CsvColumnMapping;
};

type AiGenerateSubjectJobData = {
  jobId: string;
  userId: string;
  subjectId: string;
  questionBankTitle: string;
  questionCount: number;
  timeLimitMinutes: number;
  instructions?: string;
};

type AiGenerateNotesJobData = {
  jobId: string;
  filePath: string;
  originalFilename: string;
  userId: string;
  subjectId: string;
  questionBankTitle: string;
  questionCount: number;
  timeLimitMinutes: number;
  instructions?: string;
};

type AiGenerateDirectQuizJobData = {
  jobId: string;
  userId: string;
  subjectId: string;
  quizTitle: string;
  questionCount: number;
  timeLimitMinutes: number;
  totalMarks: number;
  assignmentCourseId: string;
  assignmentYearId?: string;
  assignmentBranchId?: string;
  assignmentSemester?: number;
  instructions?: string;
};

async function loadRecords(filePath: string) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const records: any[] = [];
  try {
    const parser = fs.createReadStream(filePath).pipe(parse({
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }));

    for await (const record of parser) {
      records.push(record);
    }
  } catch (error: any) {
    throw new Error(`Failed to parse CSV: ${error.message}`);
  }

  return records;
}

function normalizeQuestionText(text: string) {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

async function resolveQuestionBank(record: any, subject: any, cache: Map<string, any>, userId: string) {
  const cacheKey = `${record.question_bank_title}:${subject.id}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let [questionBank] = await db.select().from(quizzes).where(
    and(
      eq(quizzes.title, record.question_bank_title),
      eq(quizzes.subject_id, subject.id),
      eq(quizzes.type, 'question_bank')
    )
  ).limit(1);

  if (!questionBank) {
    [questionBank] = await db.insert(quizzes).values({
      title: record.question_bank_title,
      subject_id: subject.id,
      course_id: subject.course_id,
      branch_id: subject.branch_id,
      semester: subject.semester,
      created_by: userId,
      type: 'question_bank',
      visibility: 'course_only',
      total_questions: 0,
    }).returning();
  }

  cache.set(cacheKey, questionBank);
  return questionBank;
}

function getValue(record: Record<string, any>, mapping: CsvColumnMapping | undefined, key: keyof CsvColumnMapping, aliases: string[] = []) {
  const directKeys = [mapping?.[key], key, ...aliases].filter(Boolean) as string[];
  for (const candidate of directKeys) {
    if (candidate in record) {
      return record[candidate];
    }
  }

  const lowered = new Map<string, any>(
    Object.entries(record).map(([k, v]) => [k.toLowerCase().trim(), v])
  );

  for (const candidate of directKeys) {
    const found = lowered.get(candidate.toLowerCase().trim());
    if (found !== undefined) {
      return found;
    }
  }

  return undefined;
}

async function processCsvImportJob(jobData: CsvImportJobData) {
  const { jobId, filePath, mapping, subjectId, questionBankTitle, userId } = jobData;

  try {
    await db.update(csv_import_jobs).set({ status: 'processing', updated_at: new Date() }).where(eq(csv_import_jobs.id, jobId));

    const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId)).limit(1);
    if (!subject) {
      throw new Error(`Target subject with ID ${subjectId} not found`);
    }

    const questionBankCache = new Map<string, any>();
    const questionBank = await resolveQuestionBank({ question_bank_title: questionBankTitle }, subject, questionBankCache, userId);

    const records = await loadRecords(filePath);
    let processedCount = 0;
    let errorCount = 0;
    let duplicateCount = 0;
    const inFileSignatures = new Set<string>();

    for (const record of records) {
      try {
        const questionText = String(getValue(record, mapping, 'question', ['question_text']) || '').trim();
        const optionA = String(getValue(record, mapping, 'option_a', ['A', 'a']) || '').trim();
        const optionB = String(getValue(record, mapping, 'option_b', ['B', 'b']) || '').trim();
        const optionCValue = getValue(record, mapping, 'option_c', ['C', 'c']);
        const optionDValue = getValue(record, mapping, 'option_d', ['D', 'd']);
        const correctOptionRaw = String(getValue(record, mapping, 'correct_option', ['answer', 'correct']) || '').toUpperCase().trim();
        let correctOption = '';

        const match = correctOptionRaw.match(/([A-D]|[1-4])/i);
        if (match) {
          const char = match[1].toUpperCase();
          const map: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
          correctOption = map[char] || char;
        }

        const difficultyRaw = String(getValue(record, mapping, 'difficulty', ['level']) || '').toLowerCase().trim();
        let difficulty = 'easy';
        if (difficultyRaw.includes('hard') || difficultyRaw.includes('adv')) difficulty = 'hard';
        else if (difficultyRaw.includes('med') || difficultyRaw.includes('int')) difficulty = 'medium';

        const imagesRaw = getValue(record, mapping, 'images');
        const explanation = getValue(record, mapping, 'explanation');
        const normalizedOptionC = optionCValue ? String(optionCValue).trim() : null;
        const normalizedOptionD = optionDValue ? String(optionDValue).trim() : null;

        if (!questionText || !optionA || !optionB || !correctOption) {
          throw new Error('Missing required fields');
        }

        const signature = normalizeQuestionText(questionText);
        if (!signature) {
          throw new Error('Question text cannot be empty after normalization');
        }

        if (inFileSignatures.has(signature)) {
          duplicateCount += 1;
          continue;
        }

        const [existingQuestion] = await db.select({ id: questions.id }).from(questions).where(and(
          eq(questions.subject_id, subject.id),
          sql`lower(regexp_replace(${questions.question_text}, '\\s+', ' ', 'g')) = ${signature}`
        )).limit(1);

        if (existingQuestion) {
          duplicateCount += 1;
          continue;
        }

        await db.insert(questions).values({
          quiz_id: questionBank.id,
          subject_id: subject.id,
          question_text: questionText,
          option_a: optionA,
          option_b: optionB,
          option_c: normalizedOptionC,
          option_d: normalizedOptionD,
          correct_option: correctOption,
          correct_option_value: getCorrectOptionValue({
            option_a: optionA,
            option_b: optionB,
            option_c: normalizedOptionC,
            option_d: normalizedOptionD,
          }, correctOption),
          difficulty,
          images: imagesRaw ? String(imagesRaw).split(',').map((url: string) => url.trim()).filter(Boolean) : [],
          explanation: explanation ? String(explanation) : null,
          course_id: subject.course_id,
          branch_id: subject.branch_id,
          semester: subject.semester,
        });

        await db.update(quizzes)
          .set({ total_questions: sql`${quizzes.total_questions} + 1` })
          .where(eq(quizzes.id, questionBank.id));

        inFileSignatures.add(signature);
        processedCount += 1;
      } catch {
        errorCount += 1;
      }
    }

    await db.update(csv_import_jobs).set({
      status: 'done',
      summary: { processed: processedCount, duplicates: duplicateCount, errors: errorCount },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } catch (error: any) {
    await db.update(csv_import_jobs).set({
      status: 'failed',
      summary: { error: error.message },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } finally {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

async function processAiGenerateSubjectJob(jobData: AiGenerateSubjectJobData) {
  const { jobId, userId, subjectId, questionBankTitle, questionCount, timeLimitMinutes, instructions } = jobData;
  const aiService = new AiPracticeService();

  try {
    await db.update(csv_import_jobs).set({ status: 'processing', updated_at: new Date() }).where(eq(csv_import_jobs.id, jobId));

    const result = await aiService.generateBySubject({
      subjectId,
      createdBy: userId,
      title: questionBankTitle,
      questionCount,
      timeLimitMinutes,
      instructions,
    });

    await db.update(csv_import_jobs).set({
      status: 'done',
      summary: {
        processed: result.total_questions,
        duplicates: 0,
        errors: 0,
        quiz_id: result.id,
        title: result.title,
      },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } catch (error: any) {
    await db.update(csv_import_jobs).set({
      status: 'failed',
      summary: { error: error.message },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  }
}

async function processAiGenerateNotesJob(jobData: AiGenerateNotesJobData) {
  const { jobId, filePath, originalFilename, userId, subjectId, questionBankTitle, questionCount, timeLimitMinutes, instructions } = jobData;
  const aiService = new AiPracticeService();

  try {
    await db.update(csv_import_jobs).set({ status: 'processing', updated_at: new Date() }).where(eq(csv_import_jobs.id, jobId));

    const result = await aiService.generateByNotesPdf({
      subjectId,
      createdBy: userId,
      title: questionBankTitle,
      questionCount,
      timeLimitMinutes,
      instructions,
      filePath,
      originalFilename,
    });

    await db.update(csv_import_jobs).set({
      status: 'done',
      summary: {
        processed: result.total_questions,
        duplicates: 0,
        errors: 0,
        quiz_id: result.id,
        title: result.title,
      },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } catch (error: any) {
    await db.update(csv_import_jobs).set({
      status: 'failed',
      summary: { error: error.message },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } finally {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

async function processAiGenerateDirectQuizJob(jobData: AiGenerateDirectQuizJobData) {
  const {
    jobId,
    userId,
    subjectId,
    quizTitle,
    questionCount,
    timeLimitMinutes,
    totalMarks,
    assignmentCourseId,
    assignmentYearId,
    assignmentBranchId,
    assignmentSemester,
    instructions,
  } = jobData;
  const aiService = new AiPracticeService();

  try {
    await db.update(csv_import_jobs).set({ status: 'processing', updated_at: new Date() }).where(eq(csv_import_jobs.id, jobId));

    const result = await aiService.generateDirectPracticeQuiz({
      subjectId,
      createdBy: userId,
      title: quizTitle,
      questionCount,
      timeLimitMinutes,
      totalMarks,
      assignmentCourseId,
      assignmentYearId,
      assignmentBranchId,
      assignmentSemester,
      instructions,
    });

    await db.update(csv_import_jobs).set({
      status: 'done',
      summary: {
        processed: result.total_questions,
        duplicates: result.duplicates_filtered,
        errors: 0,
        quiz_id: result.id,
        title: result.title,
      },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  } catch (error: any) {
    await db.update(csv_import_jobs).set({
      status: 'failed',
      summary: { error: error.message },
      updated_at: new Date(),
    }).where(eq(csv_import_jobs.id, jobId));
  }
}

const worker = new Worker('csv-import', async (job) => {
  if (job.name === 'csv-import') {
    await processCsvImportJob(job.data as CsvImportJobData);
    return;
  }

  if (job.name === 'ai-generate-subject') {
    await processAiGenerateSubjectJob(job.data as AiGenerateSubjectJobData);
    return;
  }

  if (job.name === 'ai-generate-notes') {
    await processAiGenerateNotesJob(job.data as AiGenerateNotesJobData);
    return;
  }

  if (job.name === 'ai-generate-direct-quiz') {
    await processAiGenerateDirectQuizJob(job.data as AiGenerateDirectQuizJobData);
    return;
  }

  throw new Error(`Unsupported job type: ${job.name}`);
}, { connection: connection as any, concurrency: 4 });

worker.on('failed', async (job, err) => {
  if (!job) {
    return;
  }

  await db.update(csv_import_jobs).set({
    status: 'failed',
    summary: { error: err.message },
    updated_at: new Date(),
  }).where(eq(csv_import_jobs.id, job.data.jobId));
});
