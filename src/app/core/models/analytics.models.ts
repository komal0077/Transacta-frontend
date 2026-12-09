export interface DailyQuestionCount {
  date: string; // ISO LocalDate, e.g. "2026-12-01"
  count: number;
}

export interface QuestionCount {
  question: string;
  count: number;
}

export interface FeedbackScore {
  thumbsUp: number;
  thumbsDown: number;
  positiveRatio: number | null;
}

export interface AnalyticsUsageResponse {
  windowDays: number;
  questionsPerDay: DailyQuestionCount[];
  mostAskedQuestions: QuestionCount[];
  unansweredQuestions: QuestionCount[];
  feedback: FeedbackScore;
}
