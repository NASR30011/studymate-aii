import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  FileText,
  GraduationCap,
  Layers,
  ListChecks,
  MessageSquareText,
} from 'lucide-react';
import { HERO_WORKSPACE_URL, LIBRARY_AMBIENCE_URL } from '../data/demoData';
import type { PageId } from '../types/study';
import { useLanguage } from '../i18n/LanguageContext';

interface LandingPageProps {
  onEnterWorkspace: (page?: PageId) => void;
}

const CAPABILITIES: {
  number: string;
  title: string;
  description: string;
  outcome: string;
  targetPage: PageId;
  icon: React.ComponentType<{ className?: string }>;
  wide?: boolean;
}[] = [
  {
    number: '01',
    title: 'Centralized Lecture Library',
    description:
      'Upload PDF handouts, markdown notes, and plain-text lecture transcripts organized by course code. Search titles, inspect summary readiness, and attach study notes in seconds.',
    outcome: 'Every syllabus, reading, and review sheet in one searchable workspace.',
    targetPage: 'documents',
    icon: FileText,
    wide: true,
  },
  {
    number: '02',
    title: 'Structured Summaries & Q&A',
    description:
      'Turn dense readings into executive summaries, numbered takeaways, and key-term glossaries. Ask targeted questions and review grounded excerpts directly from your text.',
    outcome: 'Built with clean service adapters ready for Gemini API integration.',
    targetPage: 'assistant',
    icon: MessageSquareText,
  },
  {
    number: '03',
    title: 'Interactive Quiz Practice',
    description:
      'Generate multiple-choice checks from course materials, filter by difficulty, answer with instant grading, and review explanations for every missed concept.',
    outcome: 'Attempts save automatically to your progress dashboard.',
    targetPage: 'quizzes',
    icon: ListChecks,
  },
  {
    number: '04',
    title: '3D Flip Flashcards',
    description:
      'Study definitions and formulas with smooth keyboard-driven flip cards. Track mastered items versus cards still in review, or extract new cards from any document.',
    outcome: 'Fast active-recall sessions built for exam week.',
    targetPage: 'flashcards',
    icon: Layers,
  },
  {
    number: '05',
    title: 'Academic Progress Analytics',
    description:
      'Monitor weekly quiz accuracy, daily study hours, and course-by-course mastery trends in clean, tabular views designed for calm academic planning.',
    outcome: 'Spot weak topics early before midterms arrive.',
    targetPage: 'progress',
    icon: BarChart3,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01. Collect',
    title: 'Add your course materials',
    detail: 'Drop lecture PDFs or paste seminar notes under each course code.',
  },
  {
    step: '02. Distill',
    title: 'Read clear summaries',
    detail: 'Review extracted takeaways, definitions, and cited answers side by side.',
  },
  {
    step: '03. Practice',
    title: 'Test active recall',
    detail: 'Run multiple-choice quizzes and flip decks directly from your readings.',
  },
  {
    step: '04. Review',
    title: 'Track mastery over time',
    detail: 'Follow quiz scores and study consistency across the entire semester.',
  },
];

const STUDENT_STORIES = [
  {
    quote:
      'Keeping my algorithms PDFs, summaries, and shortest-path quizzes in one workspace cut my midterm prep time without skipping proofs.',
    name: 'Hannah Alvarez',
    role: 'Junior, Computer Science · University of Michigan',
  },
  {
    quote:
      'The grounded Q&A excerpts keep me anchored to what the professor actually assigned instead of guessing from generic web summaries.',
    name: 'Daniel Okafor',
    role: 'Senior, Economics · Boston University',
  },
  {
    quote:
      'Switching directly from a chapter summary into a five-question quiz and a flashcard deck made active recall effortless during finals.',
    name: 'Sofia Lindqvist',
    role: 'Sophomore, Cellular Biology · UBC',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterWorkspace }) => {
  const { language, toggleLanguage, t } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [libraryImgFailed, setLibraryImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#080D1B] text-[#E6ECF8]">
      {/* Top Bar Contract: exactly 3 zones (Wordmark | 4 single-line links | 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080D1B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button type="button" onClick={toggleLanguage} aria-label="Switch language" className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#AFC0E4] hover:text-white hover:bg-white/[0.05]">
            {language === 'ar' ? 'AR | EN' : 'EN | AR'}
          </button>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3] rounded"
          >
            StudyMate AI
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9BA8C7]">
            <a
              href="#features"
              className="whitespace-nowrap shrink-0 hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="whitespace-nowrap shrink-0 hover:text-white transition-colors"
            >
              Workflow
            </a>
            <a
              href="#insights"
              className="whitespace-nowrap shrink-0 hover:text-white transition-colors"
            >
              Insights
            </a>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="whitespace-nowrap shrink-0 hover:text-white transition-colors cursor-pointer"
            >
              Live Demo
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onEnterWorkspace('dashboard')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8166F5]"
          >
            Get Started
          </button>
        </div>
      </header>

      <main>
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-14 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#8FA8F8] tracking-wide mb-4">
                Built for university coursework
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08] mb-6"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Organize lectures, test recall, and study with clarity.
              </h1>
              <p className="text-base lg:text-[17px] leading-relaxed text-[#A4B1CE] max-w-xl mb-8">
                StudyMate AI brings your lecture documents, structured summaries,
                practice quizzes, flashcards, and progress analytics into a single
                calm workspace designed for serious academic preparation.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8166F5]"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('assistant')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#C8D3EC] hover:text-white border border-white/[0.12] hover:border-white/[0.24] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Study Assistant
                </button>
              </div>
              <p className="mt-6 text-xs text-[#7D8CAE]">
                Frontend prototype with realistic university demo data · Local text
                analysis active · Ready for Gemini API &amp; database integration
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#10192E] min-h-[290px] lg:min-h-[380px]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_WORKSPACE_URL}
                    alt="Quiet university study desk at twilight with dark-mode analytics on a laptop and open textbook"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#10192E] to-[#1A2847] p-8 text-center">
                    <GraduationCap className="w-10 h-10 text-[#4F7DF3] mb-3" />
                    <p className="font-display text-lg font-semibold text-white">
                      StudyMate AI Workspace
                    </p>
                    <p className="text-sm text-[#9BA8C7] mt-1">
                      Unified lecture library, quizzes, and analytics
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080D1B]/85 via-[#080D1B]/15 to-transparent" />
                <div className="absolute bottom-0 start-0 end-0 p-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#B6C4E3]">Active workspace preview</p>
                    <p className="font-display text-sm font-semibold text-white mt-0.5">
                      Fall 2026 · CS 301, ECON 204, PSYC 112, BIO 210
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('dashboard')}
                    className="text-xs font-semibold text-[#9EB7FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column outcome metrics strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            {[
              { value: '5', label: 'Sample university lectures loaded' },
              { value: '20', label: 'Curated multiple-choice questions' },
              { value: '8', label: 'Interactive flip flashcards ready' },
              { value: '19.5h', label: 'Logged weekly study activity' },
            ].map((stat) => (
              <div key={stat.label} className="py-6 px-4 lg:px-6 first:ps-0">
                <p className="font-mono text-2xl lg:text-3xl font-semibold text-white tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-xs text-[#8D9CBD]">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities Bento Grid */}
        <section id="features" className="border-t border-white/[0.06] bg-[#0B1222]">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#A08BF8] tracking-wide mb-2">
                Core capabilities
              </p>
              <h2
                className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Every tool you need from first lecture to final exam.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <button
                    key={cap.number}
                    type="button"
                    onClick={() => onEnterWorkspace(cap.targetPage)}
                    className={`group text-start rounded-xl border border-white/[0.08] bg-[#10192E] p-6 transition-colors hover:border-[#4F7DF3]/50 hover:bg-[#131E36] cursor-pointer flex flex-col justify-between ${
                      cap.wide ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="font-mono text-xs text-[#8FA8F8] tabular-nums">
                          {cap.number}
                        </span>
                        <Icon
                          className="w-5 h-5 text-[#7F94BE] group-hover:text-[#9EB7FF] transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-white mb-2">
                        {cap.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#A1AECB] mb-5">
                        {cap.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
                      <span className="text-xs text-[#8594B6]">{cap.outcome}</span>
                      <ArrowRight
                        className="w-4 h-4 text-[#6F84B0] group-hover:text-[#4F7DF3] group-hover:translate-x-0.5 transition-transform shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow Editorial Section */}
        <section id="workflow" className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#8FA8F8] tracking-wide mb-2">
                  Study workflow
                </p>
                <h2
                  className="font-display text-3xl font-bold tracking-tight text-white mb-4"
                  style={{ textWrap: 'balance' }}
                >
                  A structured loop built around active recall.
                </h2>
                <p className="text-sm leading-relaxed text-[#9BA8C7] mb-8">
                  Instead of burying notes across scattered PDF folders and browser
                  tabs, StudyMate AI connects each uploaded reading directly to its
                  summary, quiz bank, and flashcard deck.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#10192E] aspect-[4/3]">
                {!libraryImgFailed ? (
                  <img
                    src={LIBRARY_AMBIENCE_URL}
                    alt="Quiet modern university research library at twilight with warm desk lamps"
                    referrerPolicy="no-referrer"
                    onError={() => setLibraryImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#10192E] p-6">
                    <BookOpen className="w-10 h-10 text-[#8166F5]" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <span className="sm:col-span-3 font-mono text-xs text-[#9FAFE0] tabular-nums">
                    {item.step}
                  </span>
                  <div className="sm:col-span-9">
                    <h3 className="font-display text-lg font-semibold text-white mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9BA8C7]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Student Insights & Proof */}
        <section id="insights" className="border-t border-white/[0.06] bg-[#0B1222]">
          <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-xl">
                <p className="text-xs font-medium text-[#A08BF8] tracking-wide mb-2">
                  Student feedback
                </p>
                <h2
                  className="font-display text-3xl font-bold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Designed for real seminar, lab, and lecture workloads.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('dashboard')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#9EB7FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Enter the workspace
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STUDENT_STORIES.map((story) => (
                <figure
                  key={story.name}
                  className="rounded-xl border border-white/[0.08] bg-[#10192E] p-6 flex flex-col justify-between"
                >
                  <blockquote className="text-sm leading-relaxed text-[#D3DCF0] mb-6">
                    &ldquo;{story.quote}&rdquo;
                  </blockquote>
                  <figcaption className="pt-4 border-t border-white/[0.06]">
                    <p className="text-sm font-semibold text-white">{story.name}</p>
                    <p className="text-xs text-[#8897B8] mt-0.5">{story.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom Conversion Section */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#10192E] via-[#121D38] to-[#171A36] px-8 py-12 lg:px-14 lg:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2
                className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-white mb-3"
                style={{ textWrap: 'balance' }}
              >
                Ready to review your Fall 2026 study workspace?
              </h2>
              <p className="text-sm lg:text-base text-[#A4B1CE]">
                Explore pre-loaded lectures in Computer Science, Economics,
                Psychology, and Biology, or upload your own notes immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch StudyMate AI
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] bg-[#060A15]">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="font-display text-sm font-semibold text-white">
            StudyMate AI
          </p>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#8494B5]">
            <button
              type="button"
              onClick={() => onEnterWorkspace('documents')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Documents
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('assistant')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Study Assistant
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('quizzes')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Quizzes
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('flashcards')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('progress')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Progress
            </button>
          </div>
          <p className="text-xs text-[#6B7A9B]">
            © 2026 StudyMate AI
          </p>
        </div>
      </footer>
    </div>
  );
};
