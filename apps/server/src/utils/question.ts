export function sanitizeQuestion<T extends { correct_option?: string }>(question: T) {
  const { correct_option, ...safeQuestion } = question;
  return safeQuestion;
}

export function sanitizeQuestions<T extends { correct_option?: string }>(questions: T[] = []) {
  return questions.map((question) => sanitizeQuestion(question));
}
