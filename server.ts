import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GeminiServiceError,
  askDocumentWithGemini,
  generateQuizWithGemini,
  summarizeDocumentWithGemini,
  type AskHistoryMessage,
  type QuizDifficultyFilter,
} from './server/geminiService.ts';
import {
  MAX_PDF_BYTES,
  PdfExtractionError,
  extractTextFromPdfBuffer,
} from './server/pdfExtractor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_DOCUMENT_CHARS = 200_000;
const MIN_DOCUMENT_CHARS = 20;
const MAX_QUESTION_CHARS = 1_000;
const MAX_LANGUAGE_CHARS = 40;
const MAX_TITLE_CHARS = 200;

const app = express();
app.disable('x-powered-by');

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.post(
  '/api/extract-pdf',
  express.raw({
    type: ['application/pdf', 'application/octet-stream'],
    limit: MAX_PDF_BYTES,
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawBody = req.body as unknown;
      if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        res.status(400).json({
          error: 'No PDF binary data received. Please select a valid PDF file.',
          code: 'EMPTY_FILE',
        });
        return;
      }

      const rawHeader = req.headers['x-file-name'];
      let fileName = 'document.pdf';
      if (typeof rawHeader === 'string' && rawHeader.trim().length > 0) {
        try {
          fileName = decodeURIComponent(rawHeader.trim()).slice(0, 160);
        } catch {
          fileName = rawHeader.trim().slice(0, 160);
        }
      }

      const extracted = await extractTextFromPdfBuffer(rawBody, fileName);
      res.status(200).json(extracted);
    } catch (err) {
      next(err);
    }
  },
);

app.post(
  '/api/summarize',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as unknown;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ error: 'Request body must be a JSON object.' });
        return;
      }

      const { documentText, language } = body as {
        documentText?: unknown;
        language?: unknown;
      };

      if (typeof documentText !== 'string') {
        res
          .status(400)
          .json({ error: 'documentText is required and must be a string.' });
        return;
      }

      const cleanedText = documentText.trim();
      if (cleanedText.length === 0) {
        res.status(400).json({ error: 'documentText cannot be empty.' });
        return;
      }

      if (cleanedText.length < MIN_DOCUMENT_CHARS) {
        res.status(400).json({
          error: `documentText must be at least ${MIN_DOCUMENT_CHARS} characters long to summarize.`,
        });
        return;
      }

      if (cleanedText.length > MAX_DOCUMENT_CHARS) {
        res.status(413).json({
          error: `documentText exceeds the maximum allowed length of ${MAX_DOCUMENT_CHARS.toLocaleString()} characters.`,
        });
        return;
      }

      let safeLanguage = 'English';
      if (language !== undefined) {
        if (typeof language !== 'string') {
          res.status(400).json({ error: 'language must be a string.' });
          return;
        }
        const trimmedLang = language.trim();
        if (trimmedLang.length > MAX_LANGUAGE_CHARS) {
          res.status(400).json({
            error: `language must be ${MAX_LANGUAGE_CHARS} characters or fewer.`,
          });
          return;
        }
        if (trimmedLang.length > 0) {
          safeLanguage = trimmedLang.replace(/[\r\n\t]+/g, ' ');
        }
      }

      const summary = await summarizeDocumentWithGemini(cleanedText, safeLanguage);
      res.status(200).json(summary);
    } catch (err) {
      next(err);
    }
  },
);

app.post(
  '/api/quiz',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as unknown;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ error: 'Request body must be a JSON object.' });
        return;
      }
      const input = body as {
        documentText?: unknown;
        documentTitle?: unknown;
        count?: unknown;
        difficulty?: unknown;
        language?: unknown;
      };
      if (typeof input.documentText !== 'string' || !input.documentText.trim()) {
        res.status(400).json({ error: 'documentText is required and cannot be empty.' });
        return;
      }
      if ([...input.documentText].length > MAX_DOCUMENT_CHARS) {
        res.status(413).json({ error: `documentText must be ${MAX_DOCUMENT_CHARS.toLocaleString()} characters or fewer.` });
        return;
      }
      const documentText = input.documentText.trim();
      const count = input.count === undefined ? 5 : input.count;
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 15) {
        res.status(400).json({ error: 'count must be an integer from 1 to 15.' });
        return;
      }
      const allowedDifficulties: QuizDifficultyFilter[] = [
        'All', 'Foundational', 'Intermediate', 'Advanced',
      ];
      const difficulty = input.difficulty === undefined ? 'All' : input.difficulty;
      if (typeof difficulty !== 'string' || !allowedDifficulties.includes(difficulty as QuizDifficultyFilter)) {
        res.status(400).json({ error: 'difficulty must be All, Foundational, Intermediate, or Advanced.' });
        return;
      }
      const language = input.language === undefined ? 'English' : input.language;
      if (language !== 'English' && language !== 'Arabic') {
        res.status(400).json({ error: 'language must be English or Arabic.' });
        return;
      }
      if (input.documentTitle !== undefined && typeof input.documentTitle !== 'string') {
        res.status(400).json({ error: 'documentTitle must be a string.' });
        return;
      }
      const documentTitle = typeof input.documentTitle === 'string'
        ? input.documentTitle.trim().slice(0, MAX_TITLE_CHARS)
        : 'Uploaded Document';

      const result = await generateQuizWithGemini({
        documentText,
        documentTitle,
        count,
        difficulty: difficulty as QuizDifficultyFilter,
        language,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

app.post(
  '/api/ask',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as unknown;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ error: 'Request body must be a JSON object.' });
        return;
      }

      const { documentText, documentTitle, question, history } = body as {
        documentText?: unknown;
        documentTitle?: unknown;
        question?: unknown;
        history?: unknown;
      };

      if (typeof documentText !== 'string') {
        res
          .status(400)
          .json({ error: 'documentText is required and must be a string.' });
        return;
      }

      const cleanedText = documentText.trim();
      if (cleanedText.length === 0) {
        res.status(400).json({
          error:
            'This document has no extracted text yet. Upload a text-based PDF, TXT, or MD file, or add notes in My Documents.',
        });
        return;
      }

      if (cleanedText.length > MAX_DOCUMENT_CHARS) {
        res.status(413).json({
          error: `documentText exceeds the maximum allowed length of ${MAX_DOCUMENT_CHARS.toLocaleString()} characters.`,
        });
        return;
      }

      if (typeof question !== 'string' || !question.trim()) {
        res
          .status(400)
          .json({ error: 'question is required and cannot be empty.' });
        return;
      }

      const cleanedQuestion = question.trim();
      if (cleanedQuestion.length > MAX_QUESTION_CHARS) {
        res.status(400).json({
          error: `question must be ${MAX_QUESTION_CHARS} characters or fewer.`,
        });
        return;
      }

      const safeTitle =
        typeof documentTitle === 'string' && documentTitle.trim()
          ? documentTitle.trim().slice(0, MAX_TITLE_CHARS)
          : 'Uploaded Document';

      const safeHistory: AskHistoryMessage[] = Array.isArray(history)
        ? history
            .filter(
              (item): item is AskHistoryMessage =>
                Boolean(item) &&
                typeof item === 'object' &&
                ((item as { role?: unknown }).role === 'user' ||
                  (item as { role?: unknown }).role === 'assistant') &&
                typeof (item as { content?: unknown }).content === 'string' &&
                (item as { content: string }).content.trim().length > 0,
            )
            .slice(-6)
            .map((item) => ({
              role: item.role,
              content: item.content.trim().slice(0, 1_500),
            }))
        : [];

      const result = await askDocumentWithGemini({
        documentText: cleanedText,
        documentTitle: safeTitle,
        question: cleanedQuestion,
        history: safeHistory,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

// Explicit JSON 404 for unknown API routes
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Mount Vite in dev or serve built assets in production
async function configureFrontend() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    return;
  }

  const distDir = path.resolve(__dirname, 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }
}

// Centralized error handler (never leaks stack traces or API keys)
app.use(
  (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (err instanceof PdfExtractionError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }

    if (err instanceof GeminiServiceError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }

    const bodyErr = err as { type?: string; status?: number } | null;
    if (bodyErr?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    if (bodyErr?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request payload is too large.' });
      return;
    }

    console.error('Unhandled server error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  },
);

async function startServer() {
  await configureFrontend();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `StudyMate AI server running on http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
