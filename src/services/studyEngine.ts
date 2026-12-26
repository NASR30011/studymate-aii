import { CURATED_QUIZ_BANKS } from '../data/demoData';
import type {
  ChatMessage,
  DocumentSummary,
  Flashcard,
  KeyTerm,
  QuizQuestion,
  StudyDocument,
} from '../types/study';

type QuizDifficultyFilter = 'All' | 'Foundational' | 'Intermediate' | 'Advanced';

/**
 * Study analysis & backend API client.
 * Uses server-side Express endpoints for PDF extraction (/api/extract-pdf),
 * Gemini summarization (/api/summarize), and grounded Gemini Q&A (/api/ask).
 * Keeps Unicode-aware local helpers for offline fallback, quizzes, and flashcards.
 */

const STOP_WORDS = new Set([
  // English
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'into', 'when', 'where',
  'which', 'while', 'have', 'been', 'will', 'more', 'than', 'also', 'such',
  'each', 'other', 'only', 'both', 'most', 'some', 'over', 'after', 'before',
  'between', 'through', 'during', 'about', 'because', 'their', 'there', 'they',
  'these', 'those', 'what', 'your', 'does', 'using', 'used', 'makes', 'make',
  'very', 'many', 'can', 'are', 'was', 'were', 'has', 'had', 'not', 'but',
  'its', 'all', 'one', 'two', 'three', 'four', 'five', 'per', 'may', 'must',
  'even', 'much', 'then', 'upon', 'across', 'along', 'without', 'within',
  // Arabic
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'كان', 'كانت', 'يكون', 'ما', 'هو', 'هي', 'هم',
  'هن', 'أن', 'ان', 'إن', 'او', 'أو', 'ثم', 'لكن', 'كل', 'بعض', 'عند',
  'بعد', 'قبل', 'بين', 'حتى', 'حيث', 'كيف', 'لماذا', 'متى', 'أين', 'اين',
  'هل', 'اشرح', 'وضح', 'اذكر',
]);

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?؟])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function capitalizeWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export interface PdfExtractionApiResponse {
  text: string;
  pages: number;
  wordCount: number;
  charCount: number;
}

export async function extractPdfTextAsync(
  file: File,
): Promise<PdfExtractionApiResponse> {
  let response: Response;
  try {
    response = await fetch('/api/extract-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    });
  } catch {
    throw new Error(
      'Network error while reaching the server to extract PDF text. Make sure the Express backend is running.',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverMessage =
      payload &&
      typeof payload === 'object' &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `PDF extraction failed (${response.status}).`;
    throw new Error(serverMessage);
  }

  const data = payload as Partial<PdfExtractionApiResponse> | null;
  if (
    !data ||
    typeof data.text !== 'string' ||
    !data.text.trim() ||
    typeof data.pages !== 'number'
  ) {
    throw new Error('The server returned an invalid PDF extraction response.');
  }

  return {
    text: data.text,
    pages: data.pages,
    wordCount: typeof data.wordCount === 'number' ? data.wordCount : countWords(data.text),
    charCount: typeof data.charCount === 'number' ? data.charCount : data.text.length,
  };
}

export function generateSummaryFromText(text: string): DocumentSummary {
  const sentences = splitSentences(text);
  const words = countWords(text);
  const readingTimeMinutes = Math.max(1, Math.round(words / 180));

  if (sentences.length === 0) {
    return {
      executiveSummary:
        'Add or paste lecture notes to extract a concise summary, key takeaways, and important vocabulary directly from your material.',
      keyPoints: [],
      importantTerms: [],
      readingTimeMinutes: 1,
      generatedAt: new Date().toISOString(),
      sourceMode: 'local-analysis',
    };
  }

  // Term frequency scoring
  const freq = new Map<string, number>();
  for (const token of tokenize(text)) {
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }

  const scored = sentences.map((sentence, idx) => {
    const tokens = tokenize(sentence);
    const score =
      tokens.reduce((sum, t) => sum + (freq.get(t) ?? 0), 0) /
        Math.max(tokens.length, 4) +
      (idx === 0 ? 1.2 : 0) +
      (idx === sentences.length - 1 ? 0.5 : 0);
    return { sentence, score, idx };
  });

  const topForSummary = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(2, sentences.length))
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.sentence);

  const keyPoints = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(4, sentences.length))
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.sentence);

  // Extract top distinctive terms with contextual sentences
  const topTerms = [...freq.entries()]
    .filter(([word, count]) => count >= 2 || word.length >= 6)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 4);

  const importantTerms: KeyTerm[] = topTerms.map(([term]) => {
    const match =
      sentences.find((s) => s.toLowerCase().includes(term)) ?? sentences[0];
    return {
      term: capitalizeWord(term),
      definition: match.length > 140 ? `${match.slice(0, 137)}…` : match,
    };
  });

  return {
    executiveSummary: topForSummary.join(' '),
    keyPoints,
    importantTerms,
    readingTimeMinutes,
    generatedAt: new Date().toISOString(),
    sourceMode: 'local-analysis',
  };
}

export interface SummarizeApiResponse {
  executiveSummary: string;
  keyPoints: string[];
  importantTerms: KeyTerm[];
  contextMode?: 'full' | 'sampled';
  note?: string;
}

export async function summarizeDocumentAsync(
  documentText: string,
  language = 'English',
): Promise<DocumentSummary> {
  const words = countWords(documentText);
  const readingTimeMinutes = Math.max(1, Math.round(words / 180));

  let response: Response;
  try {
    response = await fetch('/api/summarize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        documentText,
        language,
      }),
    });
  } catch {
    throw new Error(
      'Network error while reaching the summarization server. Check your connection or use offline analysis.',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverMessage =
      payload &&
      typeof payload === 'object' &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Summarization request failed (${response.status}).`;
    throw new Error(serverMessage);
  }

  const data = payload as Partial<SummarizeApiResponse> | null;
  if (
    !data ||
    typeof data.executiveSummary !== 'string' ||
    !Array.isArray(data.keyPoints) ||
    !Array.isArray(data.importantTerms)
  ) {
    throw new Error('The server returned an unexpected summary format.');
  }

  return {
    executiveSummary: data.executiveSummary,
    keyPoints: data.keyPoints,
    importantTerms: data.importantTerms,
    readingTimeMinutes,
    generatedAt: new Date().toISOString(),
    sourceMode: 'gemini',
    contextMode: data.contextMode,
    note: data.note,
  };
}

export interface GenerateQuizApiResponse {
  questions: QuizQuestion[];
  contextMode: 'full' | 'chunked';
  note?: string;
}

export async function generateQuizAsync(
  doc: StudyDocument,
  count: number,
  difficultyFilter: QuizDifficultyFilter,
  language: 'Arabic' | 'English',
): Promise<GenerateQuizApiResponse> {
  if (!doc.content.trim()) throw new Error('Add lecture text before generating a quiz.');
  let response: Response;
  try {
    response = await fetch('/api/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentText: doc.content,
        documentTitle: doc.title,
        count,
        difficulty: difficultyFilter,
        language,
      }),
    });
  } catch {
    throw new Error('Network error while reaching the quiz generation server. Check your connection and retry.');
  }
  let payload: unknown = null;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok) {
    const message = payload && typeof payload === 'object' &&
      typeof (payload as { error?: unknown }).error === 'string'
      ? (payload as { error: string }).error
      : `Quiz request failed (${response.status}).`;
    throw new Error(message);
  }
  const data = payload as Partial<GenerateQuizApiResponse> | null;
  if (!data || !Array.isArray(data.questions)) {
    throw new Error('The server returned an unexpected quiz format.');
  }
  const questions = data.questions.flatMap((item, index) => {
    if (!item || typeof item.question !== 'string' || !item.question.trim() ||
      !Array.isArray(item.options) || item.options.length !== 4 ||
      item.options.some((option) => typeof option !== 'string' || !option.trim()) ||
      new Set(item.options.map((option) => option.trim().toLocaleLowerCase())).size !== 4 ||
      !Number.isInteger(item.correctIndex) || item.correctIndex < 0 || item.correctIndex > 3 ||
      typeof item.explanation !== 'string' || typeof item.sourceTopic !== 'string' ||
      !['Foundational', 'Intermediate', 'Advanced'].includes(item.difficulty)) return [];
    return [{ ...item, id: `gemini-${doc.id}-${Date.now()}-${index}` }];
  });
  return {
    questions,
    contextMode: data.contextMode === 'chunked' ? 'chunked' : 'full',
    note: typeof data.note === 'string' ? data.note : undefined,
  };
}

export interface AskApiResponse {
  answer: string;
  foundInDocument: boolean;
  excerpt?: string;
  contextMode: 'full' | 'chunked';
  chunksUsed?: number;
  totalChunks?: number;
}

export async function askDocumentAsync(
  doc: StudyDocument,
  question: string,
  history: ChatMessage[] = [],
): Promise<AskApiResponse> {
  const documentText = doc.content.trim();
  if (!documentText) {
    throw new Error(
      `No extracted text is available for "${doc.title}". Upload a text-based PDF, TXT, or MD file, or add notes in My Documents.`,
    );
  }

  let response: Response;
  try {
    response = await fetch('/api/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        documentText,
        documentTitle: doc.title,
        question,
        history: history.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      }),
    });
  } catch {
    throw new Error(
      'Network error while reaching the AI Assistant server. Verify the Express server is running and try again.',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverMessage =
      payload &&
      typeof payload === 'object' &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Assistant request failed (${response.status}).`;
    throw new Error(serverMessage);
  }

  const data = payload as Partial<AskApiResponse> | null;
  if (!data || typeof data.answer !== 'string' || !data.answer.trim()) {
    throw new Error('The server returned an invalid answer format.');
  }

  return {
    answer: data.answer.trim(),
    foundInDocument:
      typeof data.foundInDocument === 'boolean' ? data.foundInDocument : true,
    excerpt:
      typeof data.excerpt === 'string' && data.excerpt.trim().length > 0
        ? data.excerpt.trim()
        : undefined,
    contextMode: data.contextMode === 'chunked' ? 'chunked' : 'full',
    chunksUsed: data.chunksUsed,
    totalChunks: data.totalChunks,
  };
}

export function answerQuestionLocally(
  doc: StudyDocument,
  question: string,
): { answer: string; excerpt?: string } {
  const rawText = doc.content.trim();
  if (!rawText) {
    return {
      answer:
        'This document does not have extracted text yet. Open My Documents and paste lecture notes into it so I can search and quote passages for you.',
    };
  }

  const qLower = question.toLowerCase();
  const sentences = splitSentences(rawText);
  const queryTokens = tokenize(question);

  // Summary / overview intent
  if (
    qLower.includes('summar') ||
    qLower.includes('overview') ||
    qLower.includes('main idea') ||
    qLower.includes('key point') ||
    qLower.includes('ملخص') ||
    qLower.includes('لخص')
  ) {
    const summary = doc.summary ?? generateSummaryFromText(rawText);
    return {
      answer: summary.executiveSummary,
      excerpt: summary.keyPoints[0] ? `"${summary.keyPoints[0]}"` : undefined,
    };
  }

  // Terms intent
  if (
    qLower.includes('term') ||
    qLower.includes('vocab') ||
    qLower.includes('definition') ||
    qLower.includes('glossary') ||
    qLower.includes('مصطلح') ||
    qLower.includes('تعريف')
  ) {
    const summary = doc.summary ?? generateSummaryFromText(rawText);
    const list = summary.importantTerms
      .map((item) => `${item.term}: ${item.definition}`)
      .join(' ');
    return {
      answer: list || 'No repeating glossary terms were found in this text.',
    };
  }

  // Relevance ranking over document sentences
  const ranked = sentences
    .map((sentence) => {
      const sLower = sentence.toLowerCase();
      let score = 0;
      for (const token of queryTokens) {
        if (sLower.includes(token)) {
          score += token.length > 6 ? 2 : 1;
        }
      }
      return { sentence, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    const fallback = sentences[0] ?? '';
    return {
      answer: `I couldn't find a direct passage mentioning those exact terms in "${doc.title}". Try asking about topics from the summary, or add more lecture notes to expand coverage.`,
      excerpt: fallback ? `"${fallback}"` : undefined,
    };
  }

  const topTwo = ranked.slice(0, 2).map((r) => r.sentence);
  return {
    answer: `Based on "${doc.title}", here is the closest relevant explanation: ${topTwo.join(' ')}`,
    excerpt: `"${ranked[0].sentence}"`,
  };
}

export function generateQuizForDocument(
  doc: StudyDocument,
  count: number,
  difficultyFilter: 'All' | 'Foundational' | 'Intermediate' | 'Advanced',
): QuizQuestion[] {
  const curated = CURATED_QUIZ_BANKS[doc.id];
  if (curated && curated.length > 0) {
    const filtered =
      difficultyFilter === 'All'
        ? curated
        : curated.filter((q) => q.difficulty === difficultyFilter);
    const pool = filtered.length > 0 ? filtered : curated;
    return pool.slice(0, Math.min(count, pool.length));
  }

  // Generate cloze/definition MCQs directly from the document's extracted text
  const summary = doc.summary ?? generateSummaryFromText(doc.content);
  const terms = summary.importantTerms;
  const sentences = splitSentences(doc.content);

  if (terms.length >= 2 && sentences.length >= 2) {
    const questions: QuizQuestion[] = [];
    const distractorPool = terms.map((t) => t.term);

    terms.slice(0, Math.min(count, terms.length)).forEach((item, index) => {
      const sentence =
        sentences.find((s) =>
          s.toLowerCase().includes(item.term.toLowerCase()),
        ) ?? item.definition;

      const escaped = item.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\s)${escaped}(?=\\s|$|[.,;:!?؟])`, 'i');
      const masked = regex.test(sentence)
        ? sentence.replace(regex, '$1________')
        : `Which key concept from "${doc.title}" matches this context: "${item.definition}"`;

      const distractors = distractorPool.filter((t) => t !== item.term);
      while (distractors.length < 3) {
        distractors.push(
          ['None of the above', 'Alternative model', 'Baseline estimate'][
            distractors.length
          ],
        );
      }

      const options = [item.term, ...distractors.slice(0, 3)];
      const correctIndex = index % options.length;
      const rotated = [
        ...options.slice(options.length - correctIndex),
        ...options.slice(0, options.length - correctIndex),
      ];

      questions.push({
        id: `gen-${doc.id}-${index}`,
        question: masked,
        options: rotated,
        correctIndex: rotated.indexOf(item.term),
        explanation: `Source passage: ${sentence}`,
        difficulty: 'Foundational',
        sourceTopic: item.term,
      });
    });

    return questions;
  }

  return [];
}

export function generateFlashcardsFromDocument(
  doc: StudyDocument,
  existingCards: Flashcard[],
): Flashcard[] {
  const summary = doc.summary ?? generateSummaryFromText(doc.content);
  const existingFronts = new Set(
    existingCards.map((c) => c.front.toLowerCase()),
  );

  const created: Flashcard[] = [];
  for (const item of summary.importantTerms) {
    const front = `Define or explain: ${item.term}`;
    if (!existingFronts.has(front.toLowerCase())) {
      created.push({
        id: `fc-gen-${doc.id}-${Date.now()}-${created.length}`,
        documentId: doc.id,
        courseCode: doc.courseCode,
        front,
        back: item.definition,
        mastered: false,
        reviewCount: 0,
      });
    }
  }
  return created;
}
