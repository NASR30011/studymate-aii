import React, { useMemo, useState } from 'react';
import type { StudyState } from '../types/study';
import { formatDuration, formatShortDate } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

interface ProgressPageProps {
  state: StudyState;
  onStartQuiz: (documentId: string) => void;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  state,
  onStartQuiz,
}) => {
  const { t } = useLanguage();
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [hoveredQuizIdx, setHoveredQuizIdx] = useState<number | null>(null);

  const totalHours = state.dailyLogs.reduce((sum, d) => sum + d.hours, 0);
  const totalReviewed = state.dailyLogs.reduce(
    (sum, d) => sum + d.cardsReviewed,
    0,
  );
  const avgScore =
    state.quizAttempts.length > 0
      ? Math.round(
          state.quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) /
            state.quizAttempts.length,
        )
      : 0;
  const maxHours = Math.max(4, ...state.dailyLogs.map((d) => d.hours));

  const sortedAttempts = useMemo(
    () =>
      [...state.quizAttempts].sort(
        (a, b) =>
          new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime(),
      ),
    [state.quizAttempts],
  );

  const courseBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { courseCode: string; courseName: string; scores: number[]; mastered: number; cards: number }
    >();
    for (const doc of state.documents) {
      if (!map.has(doc.courseCode)) {
        map.set(doc.courseCode, {
          courseCode: doc.courseCode,
          courseName: doc.courseName,
          scores: [],
          mastered: 0,
          cards: 0,
        });
      }
    }
    for (const att of state.quizAttempts) {
      const entry = map.get(att.courseCode);
      if (entry) entry.scores.push(att.scorePercent);
    }
    for (const card of state.flashcards) {
      const entry = map.get(card.courseCode);
      if (entry) {
        entry.cards += 1;
        if (card.mastered) entry.mastered += 1;
      }
    }
    return Array.from(map.values());
  }, [state.documents, state.quizAttempts, state.flashcards]);

  // SVG line chart dimensions
  const chartW = 540;
  const chartH = 210;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const linePoints = sortedAttempts.map((attempt, idx) => {
    const x =
      sortedAttempts.length === 1
        ? padL + innerW / 2
        : padL + (idx / (sortedAttempts.length - 1)) * innerW;
    const y = padT + (1 - attempt.scorePercent / 100) * innerH;
    return { x, y, attempt };
  });

  const pathD = linePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaD =
    linePoints.length > 1
      ? `${pathD} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} L ${linePoints[0].x.toFixed(1)} ${(padT + innerH).toFixed(
          1,
        )} Z`
      : '';

  return (
    <div className="space-y-8 animate-view-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {t('Study Progress')}
        </h1>
        <p className="text-sm text-[#8D9CBD] mt-1">
          {t('Quiz accuracy trends, weekly study activity, and course-level mastery.')}
        </p>
      </div>

      {/* Summary Strip */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Weekly Study Time</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {totalHours.toFixed(1)}h
          </p>
          <p className="text-xs text-[#7D8CAE] mt-1.5 tabular-nums">
            {(totalHours / 7).toFixed(1)}h {t('daily average')}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Average Quiz Score</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {avgScore}%
          </p>
          <p className="text-xs text-[#7D8CAE] mt-1.5 tabular-nums">
            {t('Across')} {state.quizAttempts.length} {t('attempts')}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Cards Reviewed</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {totalReviewed}
          </p>
          <p className="text-xs text-[#7D8CAE] mt-1.5">{t('Last 7 days')}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-5">
          <p className="text-xs text-[#8D9CBD]">Courses Tracked</p>
          <p dir="ltr" className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums whitespace-nowrap [unicode-bidi:isolate]">
            {courseBreakdown.length}
          </p>
          <p className="text-xs text-[#7D8CAE] mt-1.5">{state.semesterLabel}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quiz Performance Line Chart */}
        <section className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#10192E] p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Quiz Performance Trend
              </h2>
              <p className="text-xs text-[#8494B5] mt-0.5">
                {t('Score percentage across completed assessments')}
              </p>
            </div>
            {hoveredQuizIdx !== null && linePoints[hoveredQuizIdx] && (
              <span className="font-mono text-xs text-[#9EB7FF] tabular-nums whitespace-nowrap">
                {linePoints[hoveredQuizIdx].attempt.courseCode}:{' '}
                {linePoints[hoveredQuizIdx].attempt.scorePercent}%
              </span>
            )}
          </div>

          {linePoints.length === 0 ? (
            <div className="h-[210px] flex items-center justify-center text-sm text-[#8D9CBD]">
              {t('Complete a quiz to see your performance chart.')}
            </div>
          ) : (
            <div dir="ltr" className="w-full overflow-hidden">
            <div dir="ltr" className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto overflow-hidden"
              role="img"
              aria-label="Quiz performance trend chart"
            >
              <defs>
                <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F7DF3" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#4F7DF3" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padT + (1 - tick / 100) * innerH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      x2={chartW - padR}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#7D8CAE"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {areaD && <path d={areaD} fill="url(#scoreAreaGrad)" />}
              {linePoints.length > 1 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#4F7DF3"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {linePoints.map((pt, idx) => (
                <g
                  key={pt.attempt.id}
                  onMouseEnter={() => setHoveredQuizIdx(idx)}
                  onMouseLeave={() => setHoveredQuizIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredQuizIdx === idx ? 6 : 4.5}
                    fill="#080D1B"
                    stroke={hoveredQuizIdx === idx ? '#A08BF8' : '#4F7DF3'}
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 10}
                    textAnchor="middle"
                    fill="#8494B5"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pt.attempt.courseCode.split(' ')[0]}
                  </text>
                </g>
              ))}
            </svg>
            </div>
            </div>
          )}
        </section>

        {/* Weekly Study Activity Bar Chart */}
        <section className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#10192E] p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Daily Study Activity
              </h2>
              <p className="text-xs text-[#8494B5] mt-0.5">
                {t('Hours focused over the past 7 days')}
              </p>
            </div>
            {hoveredDay !== null && (
              <span className="font-mono text-xs text-[#A08BF8] tabular-nums whitespace-nowrap">
                {state.dailyLogs[hoveredDay].date}:{' '}
                {state.dailyLogs[hoveredDay].hours.toFixed(1)}h
              </span>
            )}
          </div>

          <div dir="ltr" className="w-full h-[190px] overflow-hidden flex items-end justify-between gap-2.5 pt-4">
            {state.dailyLogs.map((log, idx) => {
              const heightPct = Math.max(8, (log.hours / maxHours) * 100);
              const isHovered = hoveredDay === idx;
              return (
                <div
                  key={log.dayLabel}
                  onMouseEnter={() => setHoveredDay(idx)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer"
                >
                  <span dir="ltr" className="font-mono text-[10px] text-[#7D8CAE] tabular-nums [unicode-bidi:isolate]">
                    {log.hours.toFixed(1)}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-colors ${
                        isHovered ? 'bg-[#8166F5]' : 'bg-[#4F7DF3]/75'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#96A5C4]">
                    {log.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Course Mastery Breakdown */}
      <section className="rounded-xl border border-white/[0.08] bg-[#10192E] p-6">
        <h2 className="font-display text-base font-semibold text-white mb-4">
          Course Mastery Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courseBreakdown.map((course) => {
            const quizAvg =
              course.scores.length > 0
                ? Math.round(
                    course.scores.reduce((s, v) => s + v, 0) /
                      course.scores.length,
                  )
                : null;
            const masteryPct = quizAvg ?? 0;

            return (
              <div
                key={course.courseCode}
                className="pt-4 border-t border-white/[0.07] first:border-t-0 md:first:border-t"
              >
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-white">
                    {course.courseCode}
                  </h3>
                  <span className="font-mono text-xs text-[#9EB7FF] tabular-nums">
                    {quizAvg !== null ? `${quizAvg}%` : 'No quiz'}
                  </span>
                </div>
                <p className="text-xs text-[#8494B5] mb-3 truncate">
                  {course.courseName} · {course.mastered}/{course.cards} cards mastered
                </p>
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#4F7DF3] to-[#8166F5]"
                    style={{ width: `${masteryPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiz History Table */}
      <section className="rounded-xl border border-white/[0.08] bg-[#10192E] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07]">
          <h2 className="font-display text-base font-semibold text-white">
            Quiz Attempt History
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs font-medium text-[#7F8FAF]">
                <th className="py-3 ps-6 pe-3">Assessment</th>
                <th className="py-3 px-3 whitespace-nowrap">Course</th>
                <th className="py-3 px-3 text-end whitespace-nowrap">Score</th>
                <th className="py-3 px-3 text-end whitespace-nowrap">Time</th>
                <th className="py-3 px-3 whitespace-nowrap">Date</th>
                <th className="py-3 ps-3 pe-6 text-end whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {[...sortedAttempts].reverse().map((attempt) => (
                <tr key={attempt.id} className="hover:bg-white/[0.025]">
                  <td className="py-3.5 ps-6 pe-3 text-sm font-medium text-white">
                    {attempt.documentTitle}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#A4B1CE] whitespace-nowrap">
                    {attempt.courseCode}
                  </td>
                  <td className="py-3.5 px-3 text-xs font-mono text-end tabular-nums whitespace-nowrap text-white">
                    {attempt.scorePercent}% ({attempt.correctCount}/
                    {attempt.totalQuestions})
                  </td>
                  <td className="py-3.5 px-3 text-xs font-mono text-end tabular-nums text-[#8D9CBD] whitespace-nowrap">
                    {formatDuration(attempt.durationSeconds)}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#8D9CBD] whitespace-nowrap tabular-nums">
                    {formatShortDate(attempt.completedAt)}
                  </td>
                  <td className="py-3.5 ps-3 pe-6 text-end whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onStartQuiz(attempt.documentId)}
                      className="text-xs font-medium text-[#9EB7FF] hover:text-white cursor-pointer"
                    >
                      Retake
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
