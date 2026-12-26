import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, LoaderCircle, RotateCcw, XCircle } from 'lucide-react';
import { generateQuizAsync, generateQuizForDocument } from '../services/studyEngine';
import type { QuizAttempt, QuizQuestion, StudyDocument } from '../types/study';
import { formatDuration } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

interface QuizzesPageProps {
  documents: StudyDocument[];
  language: 'Arabic' | 'English';
  initialDocId: string;
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onOpenDocuments: () => void;
}

type QuizPhase = 'setup' | 'active' | 'results';

export const QuizzesPage: React.FC<QuizzesPageProps> = ({
  documents,
  language,
  initialDocId,
  onSaveAttempt,
  onOpenDocuments,
}) => {
  const { t } = useLanguage();
  const usableDocs = useMemo(
    () => documents.filter((d) => d.content.trim().length > 0),
    [documents],
  );

  const [selectedDocId, setSelectedDocId] = useState(
    usableDocs.find((d) => d.id === initialDocId)?.id ??
      usableDocs[0]?.id ??
      '',
  );
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<
    'All' | 'Foundational' | 'Intermediate' | 'Advanced'
  >('All');

  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [lastDuration, setLastDuration] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const activeDoc =
    usableDocs.find((d) => d.id === selectedDocId) ?? usableDocs[0] ?? null;

  const beginQuiz = (generated: QuizQuestion[]) => {
    if (!activeDoc) return;
    if (generated.length === 0) {
      setErrorMsg(
        'Not enough structured notes in this document to generate questions. Add more text in My Documents first.',
      );
      return;
    }
    setErrorMsg('');
    setQuestions(generated);
    setAnswers({});
    setCurrentIndex(0);
    setStartedAt(Date.now());
    setPhase('active');
  };

  const handleStartQuiz = async () => {
    if (!activeDoc || isGenerating) return;
    setErrorMsg('');
    setIsGenerating(true);
    try {
      const result = await generateQuizAsync(
        activeDoc,
        questionCount,
        difficulty,
        language,
      );
      if (result.questions.length === 0) {
        throw new Error('Gemini could not create valid questions from this lecture. Try another difficulty or use the offline quiz.');
      }
      beginQuiz(result.questions);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Quiz generation failed. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOfflineQuiz = () => {
    if (!activeDoc) return;
    setErrorMsg('');
    beginQuiz(generateQuizForDocument(activeDoc, questionCount, difficulty));
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleFinishQuiz = () => {
    if (!activeDoc || questions.length === 0) return;
    const elapsedSec = Math.max(
      12,
      Math.round((Date.now() - startedAt) / 1000),
    );
    const correctCount = questions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    const scorePercent = Math.round((correctCount / questions.length) * 100);
    setLastDuration(elapsedSec);
    onSaveAttempt({
      id: `attempt-${Date.now()}`,
      documentId: activeDoc.id,
      documentTitle: activeDoc.title,
      courseCode: activeDoc.courseCode,
      totalQuestions: questions.length,
      correctCount,
      scorePercent,
      completedAt: new Date().toISOString(),
      durationSeconds: elapsedSec,
    });
    setPhase('results');
  };

  if (usableDocs.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-12 text-center animate-view-in">
        <h2 className="font-display text-lg font-semibold text-white">
          No quiz-ready documents
        </h2>
        <p className="text-sm text-[#8D9CBD] mt-1 mb-5">
          Add lecture notes to a document in My Documents to generate practice questions.
        </p>
        <button
          type="button"
          onClick={onOpenDocuments}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
        >
          Open My Documents
        </button>
      </div>
    );
  }

  // Setup Phase
  if (phase === 'setup') {
    return (
      <div className="max-w-3xl space-y-6 animate-view-in">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Quiz Generator
          </h1>
          <p className="text-sm text-[#8D9CBD] mt-1">
            Generate multiple-choice checks from your uploaded lectures and track mastery.
          </p>
        </div>

        <section className="rounded-xl border border-white/[0.08] bg-[#10192E] p-6 sm:p-8 space-y-6">
          <div>
            <label
              htmlFor="quiz-doc-select"
              className="block text-xs font-medium text-[#B2C0DF] mb-2"
            >
              Study Material
            </label>
            <select
              id="quiz-doc-select"
              value={activeDoc?.id ?? ''}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full rounded-lg border border-white/[0.12] bg-[#0B1222] px-3.5 py-2.5 text-sm text-white focus:border-[#4F7DF3] focus:outline-none cursor-pointer"
            >
              {usableDocs.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.courseCode} — {doc.title}
                </option>
              ))}
            </select>
            {activeDoc && (
              <p className="text-xs text-[#7D8CAE] mt-2">
                {activeDoc.courseName} · {activeDoc.wordCount} words available
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-medium text-[#B2C0DF] mb-2">
                Question Count
              </p>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0B1222] border border-white/[0.08]">
                {[3, 4, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`px-4 py-1.5 text-xs font-medium rounded-md tabular-nums transition-colors cursor-pointer ${
                      questionCount === count
                        ? 'bg-[#1D2B4C] text-white'
                        : 'text-[#8D9CBD] hover:text-white'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#B2C0DF] mb-2">
                Difficulty Filter
              </p>
              <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#0B1222] border border-white/[0.08]">
                {(['All', 'Foundational', 'Intermediate', 'Advanced'] as const).map(
                  (level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        difficulty === level
                          ? 'bg-[#1D2B4C] text-white'
                          : 'text-[#8D9CBD] hover:text-white'
                      }`}
                    >
                      {level}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-100" role="alert">
              <p className="min-w-0">{t(errorMsg)}</p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button type="button" onClick={handleStartQuiz} disabled={isGenerating} className="inline-flex items-center gap-1.5 rounded-md border border-rose-300/30 px-2.5 py-1.5 font-medium hover:border-rose-200/60 disabled:opacity-50">
                  {t('Retry')}
                </button>
                <button type="button" onClick={handleOfflineQuiz} disabled={isGenerating} className="rounded-md border border-white/15 px-2.5 py-1.5 font-medium hover:bg-white/[0.06] disabled:opacity-50">
                  {t('Use Offline Quiz')}
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#7D8CAE]">
              Scores and completion time are recorded in Study Progress automatically.
            </p>
            <button
              type="button"
              onClick={handleStartQuiz}
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              {t(isGenerating ? 'Generating smart exam questions with Gemini...' : 'Start Quiz')}
            </button>
          </div>
          {isGenerating && <p className="text-xs text-[#9BA8C7]" role="status">{t('Generating smart exam questions with Gemini...')}</p>}
        </section>
      </div>
    );
  }

  // Active Quiz Phase
  if (phase === 'active') {
    const currentQ = questions[currentIndex];
    const selectedOption = answers[currentQ.id];
    const answeredCount = Object.keys(answers).length;
    const progressPct = ((currentIndex + 1) / questions.length) * 100;
    const isLast = currentIndex === questions.length - 1;

    return (
      <div className="max-w-3xl space-y-6 animate-view-in">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#8FA8F8]">
              {activeDoc?.courseCode} · Question {currentIndex + 1} of{' '}
              {questions.length}
            </p>
            <h1 className="font-display text-xl font-bold text-white mt-0.5">
              {activeDoc?.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="text-xs text-[#8D9CBD] hover:text-white cursor-pointer whitespace-nowrap"
          >
            Exit quiz
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className="h-full bg-[#4F7DF3] transition-transform origin-left duration-200"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        <section className="rounded-xl border border-white/[0.08] bg-[#10192E] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-[#7D8CAE] mb-2">
              {currentQ.sourceTopic} · {currentQ.difficulty}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
              {currentQ.question}
            </h2>
          </div>

          <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
            {currentQ.options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(currentQ.id, idx)}
                  className={`w-full text-start flex items-start gap-3.5 px-4 py-3.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#4F7DF3] bg-[#17284E] text-white'
                      : 'border-white/[0.08] bg-[#0B1222] text-[#C6D1EA] hover:border-white/[0.22] hover:text-white'
                  }`}
                >
                  <span
                    className={`font-mono text-xs mt-0.5 shrink-0 ${
                      isSelected ? 'text-[#8AB0FF]' : 'text-[#6F80A3]'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="px-4 py-2 text-xs font-medium text-[#A4B1CE] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>

            <span className="text-xs text-[#7D8CAE] tabular-nums">
              {answeredCount}/{questions.length} answered
            </span>

            {isLast ? (
              <button
                type="button"
                disabled={answeredCount < questions.length}
                onClick={handleFinishQuiz}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="px-5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors cursor-pointer"
              >
                Next Question
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // Results Phase
  const correctCount = questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0,
  );
  const scorePercent = Math.round((correctCount / questions.length) * 100);

  return (
    <div className="max-w-3xl space-y-6 animate-view-in">
      <section className="rounded-xl border border-white/[0.08] bg-[#10192E] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#8FA8F8]">
            Quiz completed · {activeDoc?.courseCode}
          </p>
          <h1 className="font-display text-3xl font-bold text-white mt-1 tabular-nums">
            {scorePercent}%{' '}
            <span className="text-lg font-medium text-[#8D9CBD]">
              ({correctCount}/{questions.length} correct)
            </span>
          </h1>
          <p className="text-xs text-[#8D9CBD] mt-2 tabular-nums">
            Completed in {formatDuration(lastDuration)} · Saved to Study Progress
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleStartQuiz}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retake Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-4 py-2 text-xs font-medium text-[#D6DEF2] border border-white/[0.12] hover:border-white/[0.24] rounded-lg transition-colors cursor-pointer"
          >
            New Quiz
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-white">
          Answer Review
        </h2>
        {questions.map((q, idx) => {
          const userChoice = answers[q.id];
          const isCorrect = userChoice === q.correctIndex;
          return (
            <article
              key={q.id}
              className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  {isCorrect ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <h3 className="text-sm font-semibold text-white leading-snug">
                    {idx + 1}. {q.question}
                  </h3>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    isCorrect ? 'text-[#4ADE80]' : 'text-[#F87171]'
                  }`}
                >
                  {isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>

              <div className="ps-6 space-y-1 text-xs">
                <p className="text-[#A4B1CE]">
                  Your answer:{' '}
                  <span className="text-white">
                    {q.options[userChoice] ?? 'Not answered'}
                  </span>
                </p>
                {!isCorrect && (
                  <p className="text-[#A4B1CE]">
                    Correct answer:{' '}
                    <span className="text-[#86EFAC]">
                      {q.options[q.correctIndex]}
                    </span>
                  </p>
                )}
                <p className="text-[#8494B5] pt-1 leading-relaxed">
                  {q.explanation}
                </p>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
