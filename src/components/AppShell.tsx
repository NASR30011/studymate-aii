import React, { useState } from 'react';
import {
  BarChart3,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Layers,
  ListChecks,
  Menu,
  MessageSquareText,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { STUDENT_AVATAR_URL } from '../data/demoData';
import type { PageId } from '../types/study';
import { useLanguage } from '../i18n/LanguageContext';

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenUpload: () => void;
  onResetDemoData: () => void;
  studentName: string;
  studentMajor: string;
  semesterLabel: string;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'documents', label: 'My Documents', icon: FileText },
  { id: 'assistant', label: 'AI Study Assistant', icon: MessageSquareText },
  { id: 'quizzes', label: 'Quiz Generator', icon: ListChecks },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'progress', label: 'Study Progress', icon: BarChart3 },
];

const PAGE_TITLES: Record<PageId, string> = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  documents: 'My Documents',
  assistant: 'AI Study Assistant',
  quizzes: 'Quiz Generator',
  flashcards: 'Flashcards',
  progress: 'Study Progress',
};

export const AppShell: React.FC<AppShellProps> = ({
  activePage,
  onNavigate,
  onOpenUpload,
  onResetDemoData,
  studentName,
  studentMajor,
  semesterLabel,
  children,
}) => {
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleSelectNav = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-[#E6ECF8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[252px] lg:flex-col lg:fixed lg:inset-y-0 start-0 border-e border-white/[0.07] bg-[#0B1222]">
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-white/[0.07]">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3] rounded"
            title="Back to Landing Page"
          >
            <GraduationCap className="w-5 h-5 text-[#4F7DF3] shrink-0" aria-hidden="true" />
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              StudyMate AI
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3] ${
                  isActive
                    ? 'bg-[#162340] text-white'
                    : 'text-[#96A5C4] hover:text-white hover:bg-white/[0.04]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#6A94FF]' : 'text-[#7383A6]'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.07] p-4 space-y-3">
          <button
            type="button"
            onClick={onResetDemoData}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-[#7E8EAE] hover:text-[#CBD5EB] hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset demo workspace</span>
          </button>

          <div className="flex items-center gap-3 px-2 pt-2 border-t border-white/[0.06]">
            {!avatarFailed ? (
              <img
                src={STUDENT_AVATAR_URL}
                alt={studentName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/[0.12]"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#1E2F54] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                MC
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{studentName}</p>
              <p className="text-xs text-[#7F8FAF] truncate">
                {semesterLabel} · {studentMajor}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[264px] max-w-[82vw] flex-col bg-[#0B1222] border-e border-white/[0.08]">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/[0.07]">
              <button
                type="button"
                onClick={() => handleSelectNav('landing')}
                className="flex items-center gap-2 cursor-pointer"
              >
                <GraduationCap className="w-5 h-5 text-[#4F7DF3]" aria-hidden="true" />
                <span className="font-display text-base font-bold text-white">
                  StudyMate AI
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#96A5C4] hover:text-white cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#162340] text-white'
                        : 'text-[#96A5C4] hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#6A94FF]' : 'text-[#7383A6]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-white/[0.07] p-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs text-[#7E8EAE] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset demo workspace</span>
              </button>
              <div className="flex items-center gap-3 px-2 pt-2 border-t border-white/[0.06]">
                <div className="w-8 h-8 rounded-full bg-[#1E2F54] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  MC
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{studentName}</p>
                  <p className="text-xs text-[#7F8FAF] truncate">{semesterLabel}</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="box-border flex-1 lg:ps-[252px] min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#080D1B]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ms-2 text-[#96A5C4] hover:text-white rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="hidden sm:inline text-[#7D8CAE] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                StudyMate AI
              </button>
              <span className="hidden sm:inline text-[#4B5A7A]" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-white truncate">
                {t(PAGE_TITLES[activePage])}
              </span>
            </div>
          </div>

          <button type="button" onClick={toggleLanguage} aria-label="Switch language" className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#AFC0E4] hover:text-white hover:bg-white/[0.05]">
            {language === 'ar' ? 'AR | EN' : 'EN | AR'}
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8166F5]"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('Upload Material')}</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
