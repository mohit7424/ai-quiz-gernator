type OptionLabel = 'A' | 'B' | 'C' | 'D';

type QuestionLike = {
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
};

export function normalizeAnswerValue(value?: string | null) {
  if (!value) return null;
  const normalized = value.replace(/\s+/g, ' ').trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

export function getOptionValueByLabel(question: QuestionLike, label?: string | null) {
  const normalized = (label || '').toUpperCase() as OptionLabel;
  if (normalized === 'A') return question.option_a ?? null;
  if (normalized === 'B') return question.option_b ?? null;
  if (normalized === 'C') return question.option_c ?? null;
  if (normalized === 'D') return question.option_d ?? null;
  return null;
}

export function getCorrectOptionValue(question: QuestionLike, correctOption?: string | null) {
  return getOptionValueByLabel(question, correctOption);
}
