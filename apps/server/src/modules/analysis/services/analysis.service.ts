import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../../../config';
import { AnalysisRepository } from '../repositories/analysis.repository';
import logger from '../../../utils/logger';

const AI_ANALYSIS_TIMEOUT_MS = 12000;

function normalizeAnalysisShape(analysis: any) {
  const diagnose = analysis?.diagnose || {};
  const nextBestAction = analysis?.next_best_action || {};
  const measurableImprovement = analysis?.measurable_improvement || {};

  return {
    overallSummary: analysis?.overallSummary || 'No summary available yet.',
    strengths: Array.isArray(analysis?.strengths) ? analysis.strengths : [],
    weaknesses: Array.isArray(analysis?.weaknesses) ? analysis.weaknesses : [],
    recommendations: Array.isArray(analysis?.recommendations) ? analysis.recommendations : [],
    motivationQuote: analysis?.motivationQuote,
    diagnose: {
      misunderstood_concepts: Array.isArray(diagnose.misunderstood_concepts) ? diagnose.misunderstood_concepts : [],
      error_patterns: Array.isArray(diagnose.error_patterns) ? diagnose.error_patterns : [],
      confidence_level: diagnose.confidence_level || 'medium',
    },
    next_best_action: {
      immediate_actions: Array.isArray(nextBestAction.immediate_actions) ? nextBestAction.immediate_actions : [],
      study_plan_24h: Array.isArray(nextBestAction.study_plan_24h) ? nextBestAction.study_plan_24h : [],
      priority_topics: Array.isArray(nextBestAction.priority_topics) ? nextBestAction.priority_topics : [],
    },
    measurable_improvement: {
      baseline_accuracy: typeof measurableImprovement.baseline_accuracy === 'number' ? measurableImprovement.baseline_accuracy : 0,
      target_accuracy: typeof measurableImprovement.target_accuracy === 'number' ? measurableImprovement.target_accuracy : 0,
      expected_gain_percent: typeof measurableImprovement.expected_gain_percent === 'number' ? measurableImprovement.expected_gain_percent : 0,
      verification_window_days: typeof measurableImprovement.verification_window_days === 'number' ? measurableImprovement.verification_window_days : 7,
      success_criteria: Array.isArray(measurableImprovement.success_criteria) ? measurableImprovement.success_criteria : [],
    },
  };
}

export class AnalysisService {
  private genAI: GoogleGenerativeAI | null = null;
  private analysisRepository: AnalysisRepository;

  constructor() {
    this.analysisRepository = new AnalysisRepository();
    if (config.GEMINI_API_KEY) {
      this.genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
    }
  }

  async analyzeStudentPerformance(studentId: string) {
    const savedAnalysis = await this.analysisRepository.getSavedAnalysis(studentId);
    if (savedAnalysis?.analysis) {
      const latestSubmittedAttemptAt = await this.analysisRepository.getLatestSubmittedAttemptAt(studentId);
      const savedAt = savedAnalysis.updated_at ? new Date(savedAnalysis.updated_at) : null;

      // If newer attempts exist, recompute and overwrite stale snapshot.
      if (latestSubmittedAttemptAt && savedAt && latestSubmittedAttemptAt > savedAt) {
        return await this.refreshStudentAnalysis(studentId);
      }

      return normalizeAnalysisShape(savedAnalysis.analysis);
    }

    return await this.refreshStudentAnalysis(studentId);
  }

  async refreshStudentAnalysis(studentId: string) {
    const data = await this.analysisRepository.getStudentPerformanceData(studentId);
    
    if (data.mastery.length === 0) {
      const emptyAnalysis = {
        overallSummary: "Not enough data yet. Complete a few quizzes to see your personalized analysis!",
        strengths: [],
        weaknesses: [],
        recommendations: [],
        motivationQuote: "Every expert was once a beginner. Keep practicing!",
        diagnose: {
          misunderstood_concepts: [],
          error_patterns: [],
          confidence_level: 'low',
        },
        next_best_action: {
          immediate_actions: ['Attempt at least one quiz in your weakest subject today.'],
          study_plan_24h: ['Complete one timed quiz and review all wrong answers.'],
          priority_topics: [],
        },
        measurable_improvement: {
          baseline_accuracy: 0,
          target_accuracy: 40,
          expected_gain_percent: 40,
          verification_window_days: 7,
          success_criteria: ['Complete at least 2 quizzes this week.'],
        },
      };

      const normalized = normalizeAnalysisShape(emptyAnalysis);
      await this.analysisRepository.upsertAnalysis(studentId, normalized);
      return normalized;
    }

    let analysis: any;

    // If Gemini API is available, use AI-powered analysis
    if (this.genAI) {
      analysis = await this._generateAIAnalysis(data);
    } else {
      // Fallback: Generate analysis based on data patterns
      analysis = this._generateFallbackAnalysis(data);
    }

    const normalized = normalizeAnalysisShape(analysis);
    await this.analysisRepository.upsertAnalysis(studentId, normalized);
    return normalized;
  }

  private async _generateAIAnalysis(data: any) {
    const model = this.genAI!.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
      As an expert academic mentor, analyze the following student performance data and provide a constructive study plan.
      Student Mastery Levels:
      ${JSON.stringify(data.mastery, null, 2)}
      Recent Questions Got Wrong:
      ${JSON.stringify(data.weakQuestions, null, 2)}
      Please provide the analysis in JSON format with the following structure:
      {
        "overallSummary": "A brief summary of where the student stands.",
        "strengths": ["Subject/Topic names"],
        "weaknesses": ["Subject/Topic names"],
        "recommendations": [
          {
            "topic": "Topic name",
            "action": "Specific study advice",
            "priority": "High/Medium/Low"
          }
        ],
        "motivationQuote": "A personalized motivational quote.",
        "diagnose": {
          "misunderstood_concepts": ["Concept names student does not understand"],
          "error_patterns": ["Pattern such as formula confusion, careless mistake, time pressure"],
          "confidence_level": "low|medium|high"
        },
        "next_best_action": {
          "immediate_actions": ["3 concrete actions for next session"],
          "study_plan_24h": ["hour-level short plan for next 24h"],
          "priority_topics": ["ordered topics to focus first"]
        },
        "measurable_improvement": {
          "baseline_accuracy": number,
          "target_accuracy": number,
          "expected_gain_percent": number,
          "verification_window_days": number,
          "success_criteria": ["clear measurable checkpoints"]
        }
      }
      Focus on specific topics mentioned in the "tags" of wrong questions.
    `;

    try {
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('AI analysis timeout')), AI_ANALYSIS_TIMEOUT_MS);
        }),
      ]);
      const response = await result.response;
      let text = response.text();
      
      // Clean up markdown JSON blocks if present
      text = text.replace(/```json|```/g, '').trim();
      
      return JSON.parse(text);
    } catch (error) {
      logger.error('Gemini Analysis Error:', error);
      // Fall back to basic analysis if AI fails
      return this._generateFallbackAnalysis(data);
    }
  }

  private _generateFallbackAnalysis(data: any) {
    const masteries = data.mastery || [];
    const weakQuestions = data.weakQuestions || [];

    // Identify strengths (skill_score > 70)
    const strengths = masteries
      .filter((m: any) => m.score > 70)
      .map((m: any) => m.subject);

    // Identify weaknesses (skill_score < 40)
    const weaknesses = masteries
      .filter((m: any) => m.score < 40)
      .map((m: any) => m.subject);

    // Extract common weak topics from wrong questions
    const weakTopics = new Map<string, number>();
    weakQuestions.forEach((q: any) => {
      if (q.tags && Array.isArray(q.tags)) {
        q.tags.forEach((tag: string) => {
          weakTopics.set(tag, (weakTopics.get(tag) || 0) + 1);
        });
      }
    });

    const topWeakTopics = Array.from(weakTopics.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([topic]) => topic);

    // Generate recommendations
    const recommendations = [
      ...topWeakTopics.map((topic, idx) => ({
        topic,
        action: `Focus on understanding the concepts of ${topic}. Review related questions and practice similar problems.`,
        priority: idx === 0 ? "High" : idx === 1 ? "Medium" : "Low"
      })),
      {
        topic: "Consistency",
        action: "Maintain a regular study schedule. Consistency is key to improving your skills.",
        priority: "High"
      }
    ];

    return {
      overallSummary: `You've completed ${data.mastery.length} subjects. ${strengths.length > 0 ? `You're strong in ${strengths.slice(0, 2).join(', ')}.` : ''} ${weaknesses.length > 0 ? `Focus on improving ${weaknesses.slice(0, 2).join(', ')}.` : ''}`,
      strengths,
      weaknesses,
      recommendations,
      motivationQuote: "Progress over perfection. Each question you practice brings you closer to mastery!",
      diagnose: {
        misunderstood_concepts: topWeakTopics,
        error_patterns: [
          weakQuestions.length > 5 ? 'Repeated concept-level errors observed' : 'Limited attempt volume; need more evidence',
          'Potential retrieval gap in weak topics',
        ],
        confidence_level: weaknesses.length >= 2 ? 'low' : weaknesses.length === 1 ? 'medium' : 'high',
      },
      next_best_action: {
        immediate_actions: [
          'Re-attempt your last quiz and review every wrong question explanation.',
          'Solve 10 mixed questions from weakest topics in timed mode.',
          'Summarize each mistake as one correction rule.',
        ],
        study_plan_24h: [
          '0-30 min: Revise weak concept notes.',
          '30-60 min: Practice weak-topic MCQs.',
          '60-75 min: Review mistakes and create quick revision bullets.',
        ],
        priority_topics: topWeakTopics,
      },
      measurable_improvement: {
        baseline_accuracy: Math.round((masteries.reduce((acc: number, current: any) => acc + (current.attempted > 0 ? (current.correct / current.attempted) * 100 : 0), 0) / Math.max(1, masteries.length)) || 0),
        target_accuracy: 75,
        expected_gain_percent: 10,
        verification_window_days: 7,
        success_criteria: [
          'At least 2 consecutive quizzes above baseline accuracy.',
          'Weak-topic accuracy improves by >= 10%.',
          'Marked-for-review count decreases across attempts.',
        ],
      },
    };
  }

  async getMasteryImprovement(studentId: string, subjectId: string) {
    return await this.analysisRepository.getMasteryImprovement(studentId, subjectId);
  }
}
