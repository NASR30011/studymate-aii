import { GoogleGenAI } from '@google/genai';

export interface SummarizeResult {
  executiveSummary: string;
  keyPoints: string[];
  importantTerms: Array<{
    term: string;
    definition: string;
  }>;
  contextMode?: 'full' | 'sampled';
  note?: string;
}

export interface AskHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AskDocumentResult {
  answer: string;
  foundInDocument: boolean;
  excerpt?: string;
  contextMode: 'full' | 'chunked';
  chunksUsed?: number;
  totalChunks?: number;
}

export type QuizDifficulty = 'Foundational' | 'Intermediate' | 'Advanced';
export type QuizDifficultyFilter = 'All' | QuizDifficulty;
export interface GeneratedQuizQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: QuizDifficulty;
  sourceTopic: string;
}
export interface GenerateQuizResult {
  questions: GeneratedQuizQuestion[];
  contextMode: 'full' | 'chunked';
  note?: string;
}

export class GeminiServiceError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
  }
}

const SUMMARY_MODEL = 'gemini-helium';
const MAX_SUMMARY_DIRECT_CHARS = 60_000;
const MAX_ASK_DIRECT_CHARS = 45_000;
const MAX_QUIZ_DIRECT_CHARS = 55_000;
const CHUNK_SIZE_CHARS = 3_500;
const CHUNK_OVERLAP_CHARS = 400;
const MAX_SELECTED_CHUNKS = 10;

const MULTILINGUAL_STOP_WORDS = new Set([
  // English
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'into', 'when', 'where',
  'which', 'while', 'have', 'been', 'will', 'more', 'than', 'also', 'such',
  'each', 'other', 'only', 'both', 'most', 'some', 'over', 'after', 'before',
  'between', 'through', 'during', 'about', 'because', 'their', 'there', 'they',
  'these', 'those', 'what', 'your', 'does', 'using', 'used', 'can', 'are',
  'was', 'were', 'has', 'had', 'not', 'but', 'its', 'all', 'how', 'why',
  'who', 'explain', 'tell', 'please', 'list', 'give',
  // Arabic common stop words
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'كان', 'كانت', 'يكون', 'ما', 'هو', 'هي', 'هم',
  'هن', 'أن', 'ان', 'إن', 'او', 'أو', 'ثم', 'لكن', 'كل', 'بعض', 'عند',
  'بعد', 'قبل', 'بين', 'حتى', 'حيث', 'كيف', 'لماذا', 'متى', 'أين', 'اين',
  'هل', 'اشرح', 'وضح', 'اذكر', 'تكلم', 'قولي', 'عن', 'ليه', 'ايه', 'إيه',
]);

const SUMMARY_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: {
      type: 'string',
      description:
        'A concise 2-4 sentence summary strictly grounded in the provided lecture content.',
    },
    keyPoints: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Three to six clear, distinct takeaway statements derived exclusively from the document.',
    },
    importantTerms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: {
            type: 'string',
            description: 'A key term or concept explicitly mentioned in the document.',
          },
          definition: {
            type: 'string',
            description:
              'A concise definition based solely on how the term is explained in the document.',
          },
        },
        required: ['term', 'definition'],
      },
      description: 'Three to six important terms and definitions from the text.',
    },
  },
  required: ['executiveSummary', 'keyPoints', 'importantTerms'],
} as const;

const ASK_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'A clear, accurate answer grounded strictly in the provided document text. If the answer is not in the document, clearly state that it is not covered in the uploaded lecture.',
    },
    foundInDocument: {
      type: 'boolean',
      description:
        'True only if the answer is directly supported by the provided document text; false if the document does not contain enough information to answer.',
    },
    excerpt: {
      type: 'string',
      description:
        'An exact short verbatim quote copied directly from the provided document text that supports the answer, or an empty string if foundInDocument is false or no exact short quote applies. Never paraphrase or fabricate quotes.',
    },
  },
  required: ['answer', 'foundInDocument', 'excerpt'],
} as const;

const QUIZ_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: {
            type: 'array',
            items: { type: 'string' },
            minItems: 4,
            maxItems: 4,
          },
          correctIndex: { type: 'integer', minimum: 0, maximum: 3 },
          explanation: { type: 'string' },
          difficulty: {
            type: 'string',
            enum: ['Foundational', 'Intermediate', 'Advanced'],
          },
          sourceTopic: { type: 'string' },
        },
        required: [
          'question',
          'options',
          'correctIndex',
          'explanation',
          'difficulty',
          'sourceTopic',
        ],
      },
    },
  },
  required: ['questions'],
} as const;

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'Gemini API is not configured on the server. Set the server environment and retry.',
      503,
    );
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

function normalizeForMatch(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function tokenizeUnicode(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !MULTILINGUAL_STOP_WORDS.has(w));
}

function splitIntoOverlappingChunks(
  text: string,
  chunkSize = CHUNK_SIZE_CHARS,
  overlap = CHUNK_OVERLAP_CHARS,
): string[] {
  const chunks: string[] = [];
  if (text.length <= chunkSize) return [text];

  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    // Prefer breaking on paragraph or newline boundary when possible
    if (end < text.length) {
      const searchStart = Math.max(start + Math.floor(chunkSize * 0.65), start);
      const newlineBreak = text.lastIndexOf('\n', end);
      if (newlineBreak >= searchStart) {
        end = newlineBreak;
      } else {
        const spaceBreak = text.lastIndexOf(' ', end);
        if (spaceBreak >= searchStart) {
          end = spaceBreak;
        }
      }
    }

    // Avoid slicing a UTF-16 surrogate pair in half at a chunk boundary.
    if (
      end < text.length &&
      /[\uD800-\uDBFF]/.test(text.charAt(end - 1)) &&
      /[\uDC00-\uDFFF]/.test(text.charAt(end))
    ) end += 1;

    const slice = text.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push(slice);
    }

    if (end >= text.length) break;
    start = Math.max(end - overlap, start + 1);
    if (start < text.length && /[\uDC00-\uDFFF]/.test(text.charAt(start))) start -= 1;
  }

  return chunks;
}

function selectContextForQuestion(
  documentText: string,
  question: string,
): { contextText: string; contextMode: 'full' | 'chunked'; chunksUsed: number; totalChunks: number } {
  if (documentText.length <= MAX_ASK_DIRECT_CHARS) {
    return {
      contextText: documentText,
      contextMode: 'full',
      chunksUsed: 1,
      totalChunks: 1,
    };
  }

  const chunks = splitIntoOverlappingChunks(documentText);
  const queryTokens = tokenizeUnicode(question);

  const scored = chunks.map((chunk, index) => {
    const lower = chunk.toLowerCase();
    let score = 0;
    for (const token of queryTokens) {
      if (lower.includes(token)) {
        score += token.length > 5 ? 3 : 2;
      }
    }
    // Slight boost for first chunk (title/overview) so meta questions still have context
    if (index === 0) score += 1;
    return { index, chunk, score };
  });

  const selectedIndices = new Set<number>([0]);
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index);
  for (const item of ranked) {
    if (selectedIndices.size >= MAX_SELECTED_CHUNKS) break;
    selectedIndices.add(item.index);
  }

  const ordered = [...selectedIndices]
    .sort((a, b) => a - b)
    .map((idx) => `[Excerpt ${idx + 1} of ${chunks.length}]\n${chunks[idx]}`);

  return {
    contextText: ordered.join('\n\n'),
    contextMode: 'chunked',
    chunksUsed: selectedIndices.size,
    totalChunks: chunks.length,
  };
}

function prepareTextForSummary(
  documentText: string,
): { text: string; contextMode: 'full' | 'sampled'; note?: string } {
  if (documentText.length <= MAX_SUMMARY_DIRECT_CHARS) {
    return { text: documentText, contextMode: 'full' };
  }

  // Sample evenly from beginning, middle, and end so long documents stay within model budget
  const segmentBudget = Math.floor(MAX_SUMMARY_DIRECT_CHARS / 3);
  const head = documentText.slice(0, segmentBudget).trim();
  const midStart = Math.max(
    segmentBudget,
    Math.floor(documentText.length / 2 - segmentBudget / 2),
  );
  const middle = documentText.slice(midStart, midStart + segmentBudget).trim();
  const tail = documentText.slice(documentText.length - segmentBudget).trim();

  return {
    text: [
      '[Beginning of document]',
      head,
      '[Middle of document]',
      middle,
      '[End of document]',
      tail,
    ].join('\n\n'),
    contextMode: 'sampled',
    note: `Document length (${documentText.length.toLocaleString()} chars) exceeded the single-pass summarization limit, so representative beginning, middle, and end sections were summarized.`,
  };
}

function isTransientError(err: unknown): boolean {
  const status = getUpstreamStatus(err);
  return status === 429 || (status !== undefined && status >= 500 && status < 600);
}

function getUpstreamStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as { status?: unknown; code?: unknown };
  if (typeof record.status === 'number') return record.status;
  if (typeof record.code === 'number') return record.code;
  return undefined;
}

function validateSummarizeResult(raw: unknown): SummarizeResult {
  if (!raw || typeof raw !== 'object') {
    throw new GeminiServiceError('Gemini returned an invalid summary structure.', 502);
  }

  const candidate = raw as {
    executiveSummary?: unknown;
    keyPoints?: unknown;
    importantTerms?: unknown;
  };

  if (
    typeof candidate.executiveSummary !== 'string' ||
    !candidate.executiveSummary.trim()
  ) {
    throw new GeminiServiceError('Gemini returned an empty executive summary.', 502);
  }

  if (!Array.isArray(candidate.keyPoints)) {
    throw new GeminiServiceError('Gemini returned invalid key points.', 502);
  }

  const keyPoints = candidate.keyPoints
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());

  if (!Array.isArray(candidate.importantTerms)) {
    throw new GeminiServiceError('Gemini returned invalid glossary terms.', 502);
  }

  const importantTerms = candidate.importantTerms
    .filter(
      (item): item is { term: string; definition: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as { term?: unknown }).term === 'string' &&
        typeof (item as { definition?: unknown }).definition === 'string' &&
        (item as { term: string }).term.trim().length > 0 &&
        (item as { definition: string }).definition.trim().length > 0,
    )
    .map((item) => ({
      term: item.term.trim(),
      definition: item.definition.trim(),
    }));

  return {
    executiveSummary: candidate.executiveSummary.trim(),
    keyPoints,
    importantTerms,
  };
}

function validateAskResult(raw: unknown, providedContext: string): {
  answer: string;
  foundInDocument: boolean;
  excerpt?: string;
} {
  if (!raw || typeof raw !== 'object') {
    throw new GeminiServiceError('Gemini returned an invalid Q&A response.', 502);
  }

  const candidate = raw as {
    answer?: unknown;
    foundInDocument?: unknown;
    excerpt?: unknown;
  };

  if (typeof candidate.answer !== 'string' || !candidate.answer.trim()) {
    throw new GeminiServiceError('Gemini returned an empty answer.', 502);
  }

  const foundInDocument =
    typeof candidate.foundInDocument === 'boolean' ? candidate.foundInDocument : true;

  let verifiedExcerpt: string | undefined;
  if (
    foundInDocument &&
    typeof candidate.excerpt === 'string' &&
    candidate.excerpt.trim().length > 0
  ) {
    const cleanedExcerpt = candidate.excerpt
      .trim()
      .replace(/^["""'«]+|["""'»]+$/g, '')
      .trim();

    if (
      cleanedExcerpt.length >= 10 &&
      normalizeForMatch(providedContext).includes(normalizeForMatch(cleanedExcerpt))
    ) {
      verifiedExcerpt = cleanedExcerpt;
    }
  }

  return {
    answer: candidate.answer.trim(),
    foundInDocument,
    excerpt: verifiedExcerpt,
  };
}

function prepareQuizContext(documentText: string): {
  text: string;
  contextMode: 'full' | 'chunked';
  note?: string;
} {
  if (documentText.length <= MAX_QUIZ_DIRECT_CHARS) {
    return { text: documentText, contextMode: 'full' };
  }
  const chunks = splitIntoOverlappingChunks(documentText);
  const sampleCount = Math.min(16, chunks.length);
  const indexes = new Set<number>();
  for (let i = 0; i < sampleCount; i += 1) {
    indexes.add(Math.round((i * (chunks.length - 1)) / Math.max(sampleCount - 1, 1)));
  }
  const selected = [...indexes].sort((a, b) => a - b);
  return {
    text: selected.map((idx) => `[Lecture excerpt ${idx + 1} of ${chunks.length}]\n${chunks[idx]}`).join('\n\n'),
    contextMode: 'chunked',
    note: `Sampled ${selected.length} sections from a long lecture (${chunks.length} total sections).`,
  };
}

function validateGeneratedQuiz(
  raw: unknown,
  difficulty: QuizDifficultyFilter,
  documentTitle: string,
  count: number,
): GeneratedQuizQuestion[] {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { questions?: unknown }).questions)) {
    throw new GeminiServiceError('Gemini returned an invalid quiz response.', 502);
  }
  const rawQuestions = (raw as { questions: unknown[] }).questions;
  const normalizedTitle = normalizeForMatch(documentTitle);
  const valid: GeneratedQuizQuestion[] = [];
  for (const item of rawQuestions) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.question !== 'string' ||
      typeof candidate.explanation !== 'string' ||
      typeof candidate.sourceTopic !== 'string' ||
      !Array.isArray(candidate.options) ||
      !Number.isInteger(candidate.correctIndex) ||
      (candidate.correctIndex as number) < 0 ||
      (candidate.correctIndex as number) > 3 ||
      !['Foundational', 'Intermediate', 'Advanced'].includes(String(candidate.difficulty))
    ) continue;

    const question = candidate.question.trim();
    const explanation = candidate.explanation.trim();
    const sourceTopic = candidate.sourceTopic.trim();
    if (candidate.options.length !== 4 || candidate.options.some((option) => typeof option !== 'string')) continue;
    const options = (candidate.options as string[]).map((option) => option.trim());
    const uniqueOptions = new Set(options.map((option) => option.toLocaleLowerCase()));
    const questionLower = normalizeForMatch(question);
    if (
      !question || !explanation || !sourceTopic ||
      options.length !== 4 || options.some((option) => !option) || uniqueOptions.size !== 4 ||
      options.some((option) => /^(?:none|all) of the above\.?$/i.test(option)) ||
      (difficulty !== 'All' && candidate.difficulty !== difficulty) ||
      /---\s*page\s+\d+\s*---/i.test(question) ||
      /\bpage\s+\d+\b/i.test(question) ||
      /(?:_{3,}|\uFF3F{3,})/.test(question) ||
      /\b(?:document title|file ?name|table of contents|heading)\b/i.test(question) ||
      (normalizedTitle.length >= 4 && questionLower.includes(normalizedTitle))
    ) continue;

    valid.push({
      question,
      options: options as [string, string, string, string],
      correctIndex: candidate.correctIndex as 0 | 1 | 2 | 3,
      explanation,
      difficulty: candidate.difficulty as QuizDifficulty,
      sourceTopic,
    });
    if (valid.length >= count) break;
  }
  return valid;
}

export async function generateQuizWithGemini(params: {
  documentText: string;
  documentTitle: string;
  count: number;
  difficulty: QuizDifficultyFilter;
  language: 'Arabic' | 'English';
}): Promise<GenerateQuizResult> {
  const { documentText, documentTitle, count, difficulty, language } = params;
  const prepared = prepareQuizContext(documentText);
  const systemInstruction = [
    'You are StudyMate AI, an expert university assessment writer.',
    `Write every question, option, explanation, and source topic in ${language}, matching the lecture language naturally when it uses mixed terminology.`,
    'Create conceptual, exam-grade multiple-choice questions that assess actual understanding of ideas, causes, comparisons, definitions, and applications in the lecture.',
    'Never ask about document titles, headings, page markers, filenames, table-of-contents entries, or isolated words. Do not use cloze, fill-in-the-blank, or title-based questions.',
    'Every question must be answerable strictly from the supplied lecture text. Do not invent facts or use outside knowledge.',
    'Return exactly four non-empty, distinct, plausible, similarly styled options for every question. Options must be mutually exclusive.',
    'Never use None of the above, All of the above, or other filler options.',
    'Use the requested difficulty when it is specific; for All, include a balanced range of levels appropriate to the lecture.',
    `Return exactly ${count} questions when the provided text supports them.`,
  ].join(' ');
  const prompt = [
    'Document metadata is intentionally excluded from the question source.',
    `Requested difficulty: ${difficulty}`,
    'Create the requested academic questions from lecture content only.',
    '--- LECTURE TEXT ---',
    prepared.text,
    '--- END LECTURE TEXT ---',
  ].join('\n');
  const parsed = await runGeminiJsonInteraction(
    prompt,
    systemInstruction,
    QUIZ_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    'quiz generation request',
  );
  const questions = validateGeneratedQuiz(parsed, difficulty, documentTitle, count);
  const note = prepared.note ?? (questions.length < count
    ? `Gemini returned ${questions.length} valid questions for the available lecture text.`
    : undefined);
  return { questions, contextMode: prepared.contextMode, ...(note ? { note } : {}) };
}

function mapGeminiError(err: unknown, contextLabel = 'request'): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const status = getUpstreamStatus(err);
  const rawMessage = err instanceof Error ? err.message : '';
  const upperMsg = rawMessage.toUpperCase();

  if (
    status === 401 ||
    status === 403 ||
    upperMsg.includes('API_KEY_INVALID') ||
    upperMsg.includes('PERMISSION_DENIED')
  ) {
    return new GeminiServiceError(
      'Unable to authenticate with the Gemini API. Check that GEMINI_API_KEY is valid in Settings > Secrets or your server .env file.',
      403,
    );
  }

  if (status === 429 || upperMsg.includes('RESOURCE_EXHAUSTED')) {
    return new GeminiServiceError(
      'Gemini API rate limit or quota exceeded. Please try again shortly or verify your API tier.',
      429,
    );
  }

  if (status === 400 || upperMsg.includes('INVALID_ARGUMENT')) {
    return new GeminiServiceError(
      `The ${contextLabel} could not be processed by Gemini. Try shortening the document text.`,
      400,
    );
  }

  return new GeminiServiceError(
    `Failed to complete ${contextLabel} with Gemini API. Please try again.`,
    502,
  );
}

async function runGeminiJsonInteraction(
  prompt: string,
  systemInstruction: string,
  schema: Record<string, unknown>,
  contextLabel: string,
): Promise<unknown> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: SUMMARY_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new GeminiServiceError('Gemini returned an empty response.', 502);
      }

      try {
        return JSON.parse(rawText) as unknown;
      } catch {
        throw new GeminiServiceError(
          `Gemini returned malformed JSON. Please retry the ${contextLabel}.`,
          502,
        );
      }
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw mapGeminiError(err, contextLabel);
    }
  }

  throw mapGeminiError(lastError, contextLabel);
}

export async function summarizeDocumentWithGemini(
  documentText: string,
  language = 'English',
): Promise<SummarizeResult> {
  const prepared = prepareTextForSummary(documentText);

  const systemInstruction = [
    'You are StudyMate AI, an academic summarization assistant for university students.',
    `Write the entire output in ${language}.`,
    'Base every sentence, key point, and definition strictly on the provided lecture text.',
    'Do not invent facts, citations, examples, or outside definitions not supported by the text.',
    'If a term is mentioned without a full definition, summarize only what the text actually says about it.',
    'Return clean, clear academic prose matching the required JSON schema.',
  ].join(' ');

  const prompt = [
    'Summarize the following lecture content strictly from the provided text:',
    '---',
    prepared.text,
    '---',
  ].join('\n');

  const parsed = await runGeminiJsonInteraction(
    prompt,
    systemInstruction,
    SUMMARY_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    'summarization request',
  );

  const validated = validateSummarizeResult(parsed);
  return {
    ...validated,
    contextMode: prepared.contextMode,
    note: prepared.note,
  };
}

export async function askDocumentWithGemini(params: {
  documentText: string;
  documentTitle: string;
  question: string;
  history?: AskHistoryMessage[];
}): Promise<AskDocumentResult> {
  const { documentText, documentTitle, question, history = [] } = params;
  const selected = selectContextForQuestion(documentText, question);

  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content.trim()}`)
    .join('\n');

  const systemInstruction = [
    'You are StudyMate AI, a grounded university study assistant.',
    'Answer the student question using ONLY the provided lecture document content.',
    'Reply in the same language as the student question (for example, Arabic if asked in Arabic, English if asked in English).',
    'If the answer is NOT present in the provided document text, set foundInDocument to false, clearly state that the uploaded lecture does not contain that information, and set excerpt to an empty string.',
    'NEVER invent facts, page numbers, citations, external references, or quotations.',
    'Only populate excerpt with a short verbatim sentence copied character-for-character from the provided document text.',
  ].join(' ');

  const promptParts = [
    `Document Title: ${documentTitle}`,
    selected.contextMode === 'chunked'
      ? `Note: Showing the ${selected.chunksUsed} most relevant sections out of ${selected.totalChunks} total sections from a long document.`
      : 'Note: Full document text is provided below.',
    '--- DOCUMENT CONTENT ---',
    selected.contextText,
    '--- END DOCUMENT CONTENT ---',
  ];

  if (recentHistory) {
    promptParts.push('', 'Recent Conversation:', recentHistory);
  }

  promptParts.push('', `Student Question: ${question}`);

  const parsed = await runGeminiJsonInteraction(
    promptParts.join('\n'),
    systemInstruction,
    ASK_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    'Q&A request',
  );

  const validated = validateAskResult(parsed, selected.contextText);
  return {
    ...validated,
    contextMode: selected.contextMode,
    chunksUsed: selected.chunksUsed,
    totalChunks: selected.totalChunks,
  };
}
