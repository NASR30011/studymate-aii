export type PageId =
  | 'landing'
  | 'dashboard'
  | 'documents'
  | 'assistant'
  | 'quizzes'
  | 'flashcards'
  | 'progress';

export type DocumentStatus = 'Ready' | 'Summarized' | 'Needs Notes';

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface DocumentSummary {
  executiveSummary: string;
  keyPoints: string[];
  importantTerms: KeyTerm[];
  readingTimeMinutes: number;
  generatedAt: string;
  sourceMode: 'curated' | 'local-analysis' | 'gemini';
  contextMode?: 'full' | 'sampled';
  note?: string;
}

export interface StudyDocument {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  fileName: string;
  fileSizeLabel: string;
  fileType: 'PDF' | 'TXT' | 'MD' | 'Notes';
  pages: number;
  wordCount: number;
  uploadedAt: string;
  status: DocumentStatus;
  content: string;
  summary?: DocumentSummary;
}

export interface ChatMessage {
  id: string;
  documentId: string;
  role: 'user' | 'assistant';
  content: string;
  excerpt?: string;
  timestamp: string;
  sourceMode?: 'gemini' | 'local-analysis';
  foundInDocument?: boolean;
  contextNote?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  sourceTopic: string;
}

export interface QuizAttempt {
  id: string;
  documentId: string;
  documentTitle: string;
  courseCode: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  completedAt: string;
  durationSeconds: number;
}

export interface Flashcard {
  id: string;
  documentId: string;
  courseCode: string;
  front: string;
  back: string;
  mastered: boolean;
  lastReviewedAt?: string;
  reviewCount: number;
}

export interface StudyActivity {
  id: string;
  title: string;
  detail: string;
  courseCode: string;
  category: 'upload' | 'summary' | 'quiz' | 'flashcards';
  timestamp: string;
}

export interface DailyStudyLog {
  dayLabel: string;
  date: string;
  hours: number;
  quizzesCompleted: number;
  cardsReviewed: number;
}

export interface StudyState {
  documents: StudyDocument[];
  chatMessages: ChatMessage[];
  quizAttempts: QuizAttempt[];
  flashcards: Flashcard[];
  activities: StudyActivity[];
  dailyLogs: DailyStudyLog[];
  studentName: string;
  studentMajor: string;
  semesterLabel: string;
}
