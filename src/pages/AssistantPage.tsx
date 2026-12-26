import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import type { ChatMessage, StudyDocument } from '../types/study';
import { formatShortDate } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

interface AssistantPageProps {
  documents: StudyDocument[];
  selectedDocId: string;
  onSelectDoc: (docId: string) => void;
  messages: ChatMessage[];
  onSendMessage: (
    docId: string,
    question: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onSummarizeWithGemini: (
    docId: string,
    language: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onUseOfflineSummary: (docId: string) => void;
  onOpenDocuments: () => void;
}

const SUMMARY_LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Arabic'];

const SUGGESTED_PROMPTS = [
  'Summarize the main concepts',
  'List the key terms and definitions',
  'What are the most important exam takeaways?',
];

export const AssistantPage: React.FC<AssistantPageProps> = ({
  documents,
  selectedDocId,
  onSelectDoc,
  messages,
  onSendMessage,
  onSummarizeWithGemini,
  onUseOfflineSummary,
  onOpenDocuments,
}) => {
  const { language: uiLanguage } = useLanguage();
  const [inputValue, setInputValue] = useState('');
  const [mobileTab, setMobileTab] = useState<'summary' | 'chat'>('summary');
  const [language, setLanguage] = useState(uiLanguage === 'ar' ? 'Arabic' : 'English');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summarySuccess, setSummarySuccess] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(
    null,
  );
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => setLanguage(uiLanguage === 'ar' ? 'Arabic' : 'English'), [uiLanguage]);

  useEffect(() => {
    setSummaryError(null);
    setSummarySuccess(null);
    setChatError(null);
    setLastFailedQuestion(null);
  }, [selectedDocId]);

  const activeDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;

  const handleSummarize = async () => {
    if (!activeDoc || !activeDoc.content.trim() || isSummarizing) return;
    setIsSummarizing(true);
    setSummaryError(null);
    setSummarySuccess(null);
    const result = await onSummarizeWithGemini(activeDoc.id, language);
    setIsSummarizing(false);
    if (result.ok) {
      setSummarySuccess(`Summary generated with Gemini (${language}).`);
    } else {
      setSummaryError(
        result.error ?? 'Failed to generate summary. Please try again.',
      );
    }
  };

  const handleOfflineFallback = () => {
    if (!activeDoc || !activeDoc.content.trim() || isSummarizing) return;
    onUseOfflineSummary(activeDoc.id);
    setSummaryError(null);
    setSummarySuccess('Summary generated using offline local analysis.');
  };

  const docMessages = useMemo(
    () => (activeDoc ? messages.filter((m) => m.documentId === activeDoc.id) : []),
    [messages, activeDoc],
  );

  const sendQuestion = async (question: string) => {
    if (!activeDoc || !question.trim() || isAsking) return;
    setIsAsking(true);
    setChatError(null);
    setLastFailedQuestion(null);

    const result = await onSendMessage(activeDoc.id, question.trim());
    setIsAsking(false);

    if (!result.ok) {
      setChatError(
        result.error ?? 'Failed to get an answer from the AI Assistant.',
      );
      setLastFailedQuestion(question.trim());
    }

    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const question = inputValue.trim();
    if (!activeDoc || !question || isAsking) return;
    setInputValue('');
    void sendQuestion(question);
  };

  const handlePromptClick = (prompt: string) => {
    if (!activeDoc || isAsking) return;
    setMobileTab('chat');
    void sendQuestion(prompt);
  };

  if (!activeDoc) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-12 text-center animate-view-in">
        <BookOpen className="w-8 h-8 text-[#6D93F8] mx-auto mb-3" />
        <h2 className="font-display text-lg font-semibold text-white">
          No study materials yet
        </h2>
        <p className="text-sm text-[#8D9CBD] mt-1 mb-5">
          Upload a lecture or paste study notes to review summaries and ask questions.
        </p>
        <button
          type="button"
          onClick={onOpenDocuments}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
        >
          Go to My Documents
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header & Document Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            AI Study Assistant
          </h1>
          <p className="text-sm text-[#8D9CBD] mt-1">
            Review structured lecture summaries and ask grounded questions from your notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeDoc.id}
            onChange={(e) => onSelectDoc(e.target.value)}
            aria-label="Select study document"
            className="rounded-lg border border-white/[0.12] bg-[#10192E] px-3.5 py-2 text-xs font-medium text-white max-w-full sm:max-w-[300px] focus:border-[#4F7DF3] focus:outline-none cursor-pointer"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.courseCode} — {doc.title}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Summary language"
            className="rounded-lg border border-white/[0.12] bg-[#10192E] px-3 py-2 text-xs font-medium text-[#D6DEF2] focus:border-[#4F7DF3] focus:outline-none cursor-pointer"
          >
            {SUMMARY_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!activeDoc.content.trim() || isSummarizing}
            onClick={handleSummarize}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSummarizing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isSummarizing
                ? 'Summarizing...'
                : activeDoc.summary
                  ? 'Re-analyze with Gemini'
                  : 'Summarize with Gemini'}
            </span>
          </button>
        </div>
      </div>

      {/* Mode note */}
      <p className="text-xs text-[#7F8FAF] border-b border-white/[0.06] pb-3">
        Both summarization and Q&amp;A use the server-side Gemini API with strict
        document-only grounding. Answers cite verbatim excerpts only when verified in the
        uploaded text.
      </p>

      {/* Inline status messages */}
      {summarySuccess && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" aria-hidden="true" />
            {summarySuccess}
          </span>
          <button
            type="button"
            onClick={() => setSummarySuccess(null)}
            className="text-emerald-300/80 hover:text-white cursor-pointer whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {summaryError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-100"
        >
          <span className="inline-flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
            <span>{summaryError}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0 ps-6 sm:ps-0">
            <button
              type="button"
              onClick={handleSummarize}
              className="px-2.5 py-1 rounded-md border border-rose-300/30 hover:border-rose-200/60 text-white font-medium cursor-pointer whitespace-nowrap"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleOfflineFallback}
              className="px-2.5 py-1 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-[#E6ECF8] font-medium cursor-pointer whitespace-nowrap"
            >
              Use Offline Summary
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tab Switch */}
      <div className="lg:hidden inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1528] border border-white/[0.07]">
        <button
          type="button"
          onClick={() => setMobileTab('summary')}
          className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            mobileTab === 'summary' ? 'bg-[#1D2B4C] text-white' : 'text-[#8D9CBD]'
          }`}
        >
          Summary &amp; Terms
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            mobileTab === 'chat' ? 'bg-[#1D2B4C] text-white' : 'text-[#8D9CBD]'
          }`}
        >
          Q&amp;A Chat ({docMessages.length})
        </button>
      </div>

      {/* Main Two-Column Study Surface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Summary & Key Terms */}
        <section
          className={`lg:col-span-6 space-y-6 rounded-xl border border-white/[0.08] bg-[#10192E] p-6 ${
            mobileTab === 'summary' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="border-b border-white/[0.07] pb-4">
            <p className="text-xs text-[#8FA8F8]">
              {activeDoc.courseCode} · {activeDoc.pages} pages
              {activeDoc.summary
                ? ` · ${activeDoc.summary.readingTimeMinutes} min summary`
                : ''}
            </p>
            <h2 className="font-display text-xl font-semibold text-white mt-1">
              {activeDoc.title}
            </h2>
          </div>

          {!activeDoc.content.trim() ? (
            <div className="py-8">
              <p className="text-sm text-[#D6DEF2] font-medium mb-2">
                No extracted lecture text yet
              </p>
              <p className="text-xs leading-relaxed text-[#8D9CBD] mb-4">
                This file currently stores metadata only. Add lecture notes in My
                Documents to generate a summary, key points, and glossary terms.
              </p>
              <button
                type="button"
                onClick={onOpenDocuments}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
              >
                Add Notes in Documents
              </button>
            </div>
          ) : isSummarizing ? (
            <div className="py-8 space-y-5" aria-busy="true" aria-live="polite">
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#C2D4FF]">
                <Loader2 className="w-4 h-4 animate-spin text-[#4F7DF3]" aria-hidden="true" />
                <span>Generating structured summary with Gemini...</span>
              </div>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-3.5 w-3/4 rounded bg-white/[0.08]" />
                <div className="h-3.5 w-full rounded bg-white/[0.06]" />
                <div className="h-3.5 w-5/6 rounded bg-white/[0.06]" />
              </div>
              <div className="space-y-2.5 pt-3 animate-pulse">
                <div className="h-3 w-1/3 rounded bg-white/[0.08]" />
                <div className="h-3 w-full rounded bg-white/[0.05]" />
                <div className="h-3 w-11/12 rounded bg-white/[0.05]" />
              </div>
            </div>
          ) : !activeDoc.summary ? (
            <div className="py-8">
              <p className="text-sm text-[#D6DEF2] font-medium mb-2">
                Notes ready for summarization
              </p>
              <p className="text-xs leading-relaxed text-[#8D9CBD] mb-4">
                Generate a grounded executive summary, key takeaways, and glossary
                terms from {activeDoc.wordCount} words using Gemini.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSummarize}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
                >
                  Summarize with Gemini
                </button>
                <button
                  type="button"
                  onClick={handleOfflineFallback}
                  className="px-3.5 py-2 text-xs font-medium text-[#D6DEF2] border border-white/[0.12] hover:border-white/[0.24] rounded-lg cursor-pointer"
                >
                  Use Offline Summary
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-semibold text-white mb-2">
                  Executive Summary
                </h3>
                <p className="text-sm leading-relaxed text-[#C2CCE5]">
                  {activeDoc.summary.executiveSummary}
                </p>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-white mb-3">
                  Key Takeaways
                </h3>
                <ol className="space-y-2.5">
                  {activeDoc.summary.keyPoints.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm leading-relaxed text-[#B3C0DE]"
                    >
                      <span className="font-mono text-xs text-[#7FA0F7] tabular-nums mt-1 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-4 border-t border-white/[0.07]">
                <h3 className="font-display text-sm font-semibold text-white mb-3">
                  Important Terms
                </h3>
                <dl className="divide-y divide-white/[0.06]">
                  {activeDoc.summary.importantTerms.map((item) => (
                    <div key={item.term} className="py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-sm font-semibold text-white">
                        {item.term}
                      </dt>
                      <dd className="text-xs leading-relaxed text-[#9AA9C8] mt-1">
                        {item.definition}
                      </dd>
                    </div>
                  ))}
                </dl>
                {activeDoc.summary.note && (
                  <p className="text-[11px] text-amber-200/80 mt-3">
                    {activeDoc.summary.note}
                  </p>
                )}
                <p className="text-[11px] text-[#69799B] mt-4">
                  Updated {formatShortDate(activeDoc.summary.generatedAt)} ·{' '}
                  {activeDoc.summary.sourceMode === 'gemini'
                    ? 'Gemini summary'
                    : activeDoc.summary.sourceMode === 'curated'
                      ? 'Curated demo summary'
                      : 'Offline local analysis'}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Right: Q&A Chat Interface */}
        <section
          className={`lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#10192E] flex flex-col h-[600px] ${
            mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="px-5 py-4 border-b border-white/[0.07]">
            <h2 className="font-display text-sm font-semibold text-white">
              Ask About This Material
            </h2>
            <p className="text-xs text-[#8494B5] mt-0.5 truncate">
              Grounded Gemini Q&amp;A using {activeDoc.title} ({activeDoc.wordCount} words)
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {!activeDoc.content.trim() ? (
              <div className="h-full flex flex-col justify-center items-start space-y-3">
                <p className="text-sm font-medium text-[#D6DEF2]">
                  No extracted text to query
                </p>
                <p className="text-xs leading-relaxed text-[#8D9CBD]">
                  This document has no extracted lecture text yet. Upload a text-based
                  PDF, TXT, or MD file, or add notes in My Documents so Gemini can
                  answer questions from it.
                </p>
                <button
                  type="button"
                  onClick={onOpenDocuments}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
                >
                  Open My Documents
                </button>
              </div>
            ) : docMessages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-start space-y-4">
                <p className="text-sm text-[#A4B1CE]">
                  Start a study conversation about{' '}
                  <span className="text-white font-medium">
                    {activeDoc.courseCode}
                  </span>{' '}
                  by typing a question or choosing a prompt below.
                </p>
                <div className="flex flex-col items-start gap-2 w-full">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isAsking}
                      onClick={() => handlePromptClick(prompt)}
                      className="text-start w-full px-3.5 py-2.5 rounded-lg border border-white/[0.08] bg-[#0B1222] hover:border-[#4F7DF3]/50 text-xs text-[#C6D1EA] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              docMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#2B4B9E] text-white'
                        : 'bg-[#0B1222] border border-white/[0.07] text-[#D3DCF0]'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                    {msg.excerpt && (
                      <blockquote className="mt-3 pt-2.5 border-t border-white/[0.08] text-xs italic text-[#93A4C7]">
                        “{msg.excerpt.replace(/^["""]|["""]$/g, '')}”
                      </blockquote>
                    )}
                    {msg.role === 'assistant' &&
                      (msg.foundInDocument === false || msg.contextNote) && (
                        <p className="mt-2.5 text-[11px] text-[#7D8CAE]">
                          {msg.foundInDocument === false
                            ? 'Not found in the uploaded document text.'
                            : null}
                          {msg.foundInDocument === false && msg.contextNote ? ' · ' : null}
                          {msg.contextNote}
                        </p>
                      )}
                  </div>
                </div>
              ))
            )}

            {isAsking && (
              <div className="flex flex-col items-start" aria-busy="true">
                <div className="rounded-xl px-4 py-3 bg-[#0B1222] border border-white/[0.07] text-xs text-[#C2D4FF] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F7DF3]" aria-hidden="true" />
                  <span>Analyzing &ldquo;{activeDoc.title}&rdquo; with Gemini...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100"
              >
                <span className="inline-flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                  <span>{chatError}</span>
                </span>
                {lastFailedQuestion && (
                  <button
                    type="button"
                    onClick={() => void sendQuestion(lastFailedQuestion)}
                    className="px-2.5 py-1 rounded-md border border-rose-300/30 hover:border-rose-200/60 text-white font-medium cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-white/[0.07] bg-[#0C1426] rounded-b-xl"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={!activeDoc.content.trim() || isAsking}
                placeholder={`Ask a question about ${activeDoc.courseCode}...`}
                className="flex-1 rounded-lg border border-white/[0.1] bg-[#080D1B] px-3.5 py-2.5 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none disabled:opacity-50"
                aria-label="Ask a question about the selected document"
              />
              <button
                type="submit"
                disabled={!activeDoc.content.trim() || !inputValue.trim() || isAsking}
                className="inline-flex items-center justify-center p-2.5 rounded-lg bg-[#4F7DF3] hover:bg-[#3D6BE6] disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors cursor-pointer shrink-0"
                aria-label="Send question"
              >
                {isAsking ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
