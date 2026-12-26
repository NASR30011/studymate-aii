import React from 'react';
import {
  ArrowRight,
  FileText,
  Layers,
  ListChecks,
  MessageSquareText,
  Upload,
} from 'lucide-react';
import type { PageId, StudyState } from '../types/study';
import { formatRelativeTime } from '../utils/format';

interface DashboardPageProps {
  state: StudyState;
  onNavigate: (page: PageId, documentId?: string) => void;
  onOpenUpload: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  state,
  onNavigate,
  onOpenUpload,
}) => {
  const totalDocuments = state.documents.length;
  const completedQuizzes = state.quizAttempts.length;
  const avgQuizScore =
    completedQuizzes > 0
      ? Math.round(
          state.quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) /
            completedQuizzes,
        )
      : 0;
  const masteredCards = state.flashcards.filter((c) => c.mastered).length;
  const totalCards = state.flashcards.length;
  const weeklyHours = state.dailyLogs.reduce((sum, d) => sum + d.hours, 0);

  const courseCodes = Array.from(
    new Set(state.documents.map((doc) => doc.courseCode)),
  );

  const quickActions = [
    {
      title: 'Upload Lecture PDF',
      detail: 'Add new handouts or paste seminar notes.',
      actionLabel: 'Open uploader',
      icon: Upload,
      onClick: onOpenUpload,
    },
    {
      title: 'Summarize a Reading',
      detail: 'Extract key takeaways and terms from notes.',
      actionLabel: 'Open assistant',
      icon: MessageSquareText,
      onClick: () => onNavigate('assistant'),
    },
    {
      title: 'Take a Practice Quiz',
      detail: 'Check comprehension with graded MCQs.',
      actionLabel: 'Start quiz',
      icon: ListChecks,
      onClick: () => onNavigate('quizzes'),
    },
    {
      title: 'Review Flashcards',
      detail: `${totalCards - masteredCards} cards remaining to master.`,
      actionLabel: 'Open deck',
      icon: Layers,
      onClick: () => onNavigate('flashcards'),
    },
  ];

  return (
    <div className="space-y-8 animate-view-in">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#8D9CBD] mb-1">
            {state.semesterLabel} · {state.studentMajor}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome back, {state.studentName.split(' ')[0]}
          </h1>
        </div>
        <p className="text-xs text-[#7E8EAE] tabular-nums">
          {weeklyHours.toFixed(1)} hours logged this week
        </p>
      </div>

      {/* KPI Metrics Row */}
      <section
        aria-label="Key study metrics"
        className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Uploaded Documents</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {totalDocuments}
          </p>
          <p className="text-xs text-[#7D8CAE] mt-2">
            {state.documents.filter((d) => d.status === 'Summarized').length} summarized
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Completed Quizzes</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {completedQuizzes}
          </p>
          <p className="text-xs text-[#7D8CAE] mt-2 tabular-nums">
            {state.quizAttempts.reduce((sum, a) => sum + a.totalQuestions, 0)} questions answered
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Average Quiz Score</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {avgQuizScore}%
          </p>
          <p className="text-xs text-[#7FA0F7] mt-2">
            {avgQuizScore >= 85
              ? 'Strong exam readiness'
              : avgQuizScore >= 70
                ? 'Steady upward trend'
                : 'Schedule a review quiz'}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Flashcards Mastered</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {masteredCards}
            <span className="text-lg text-[#6F80A3]">/{totalCards}</span>
          </p>
          <p className="text-xs text-[#7D8CAE] mt-2 tabular-nums">
            {totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0}% deck mastery
          </p>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions">
        <h2 className="font-display text-base font-semibold text-white mb-3.5">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                type="button"
                onClick={action.onClick}
                className="group text-start rounded-xl border border-white/[0.08] bg-[#10192E] p-5 hover:border-[#4F7DF3]/50 hover:bg-[#131E36] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <Icon
                    className="w-5 h-5 text-[#6D93F8] mb-3.5"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-sm font-semibold text-white">
                    {action.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#8D9CBD] mt-1">
                    {action.detail}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#9EB7FF] group-hover:text-white transition-colors">
                  <span>{action.actionLabel}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-column lower section: Recent Activity & Courses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Study Activity */}
        <section className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#10192E] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
            <h2 className="font-display text-base font-semibold text-white">
              Recent Study Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#9EB7FF] hover:text-white transition-colors cursor-pointer"
            >
              View analytics
            </button>
          </div>
          {state.activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#8D9CBD]">
              No activity logged yet. Upload a document or complete a quiz to start.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {state.activities.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#8D9CBD] mt-0.5">
                      {item.courseCode} · {item.detail}
                    </p>
                  </div>
                  <span className="text-xs text-[#6F80A3] whitespace-nowrap shrink-0 tabular-nums mt-0.5">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Course Library Snapshot */}
        <section className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#10192E] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
            <h2 className="font-display text-base font-semibold text-white">
              Active Courses
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-medium text-[#9EB7FF] hover:text-white transition-colors cursor-pointer"
            >
              Manage files
            </button>
          </div>
          <ul className="divide-y divide-white/[0.06]">
            {courseCodes.map((code) => {
              const docs = state.documents.filter((d) => d.courseCode === code);
              const attempts = state.quizAttempts.filter(
                (a) => a.courseCode === code,
              );
              const avg =
                attempts.length > 0
                  ? Math.round(
                      attempts.reduce((s, a) => s + a.scorePercent, 0) /
                        attempts.length,
                    )
                  : null;
              const firstDoc = docs[0];

              return (
                <li key={code}>
                  <button
                    type="button"
                    onClick={() => onNavigate('assistant', firstDoc?.id)}
                    className="w-full px-5 py-3.5 text-start flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <FileText
                          className="w-3.5 h-3.5 text-[#7F94BE] shrink-0"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-medium text-white truncate">
                          {code}
                        </p>
                      </div>
                      <p className="text-xs text-[#8D9CBD] mt-0.5 truncate ps-5.5">
                        {firstDoc?.courseName} · {docs.length}{' '}
                        {docs.length === 1 ? 'file' : 'files'}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#B6C5E5] tabular-nums whitespace-nowrap shrink-0">
                      {avg !== null ? `${avg}% avg` : 'No quiz'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};
