import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { UploadModal } from './components/UploadModal';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { LandingPage } from './pages/LandingPage';
import { ProgressPage } from './pages/ProgressPage';
import { QuizzesPage } from './pages/QuizzesPage';
import {
  loadStudyState,
  resetStudyState,
  saveStudyState,
} from './services/storageService';
import {
  askDocumentAsync,
  countWords,
  generateFlashcardsFromDocument,
  generateSummaryFromText,
  summarizeDocumentAsync,
} from './services/studyEngine';
import type {
  Flashcard,
  PageId,
  QuizAttempt,
  StudyActivity,
  StudyDocument,
  StudyState,
} from './types/study';
import { useLanguage } from './i18n/LanguageContext';

function makeActivity(
  title: string,
  detail: string,
  courseCode: string,
  category: StudyActivity['category'],
): StudyActivity {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    detail,
    courseCode,
    category,
    timestamp: new Date().toISOString(),
  };
}

export default function App() {
  const { language } = useLanguage();
  const [state, setState] = useState<StudyState>(() => loadStudyState());
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [selectedDocId, setSelectedDocId] = useState<string>(
    () => loadStudyState().documents[0]?.id ?? '',
  );
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    const res = saveStudyState(state);
    if (!res.ok && res.error) {
      console.warn('StudyMate storage warning:', res.error);
    }
  }, [state]);

  const handleNavigate = (page: PageId, docId?: string) => {
    if (docId) setSelectedDocId(docId);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddDocument = (doc: StudyDocument) => {
    setState((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
      activities: [
        makeActivity(
          `Uploaded ${doc.fileType} Material`,
          `${doc.title} (${doc.pages} pages, ${doc.wordCount} words)`,
          doc.courseCode,
          'upload',
        ),
        ...prev.activities,
      ],
    }));
    setSelectedDocId(doc.id);
    if (activePage === 'landing') setActivePage('documents');
  };

  const handleUpdateNotes = (
    docId: string,
    content: string,
    summarize: boolean,
  ) => {
    setState((prev) => {
      const target = prev.documents.find((d) => d.id === docId);
      if (!target) return prev;
      const summary =
        summarize && content.length > 0
          ? generateSummaryFromText(content)
          : target.summary;
      const updatedDoc: StudyDocument = {
        ...target,
        content,
        wordCount: countWords(content),
        status: summary ? 'Summarized' : content ? 'Ready' : 'Needs Notes',
        summary,
      };
      return {
        ...prev,
        documents: prev.documents.map((d) => (d.id === docId ? updatedDoc : d)),
        activities: [
          makeActivity(
            summarize ? 'Generated Lecture Summary' : 'Updated Lecture Notes',
            target.title,
            target.courseCode,
            'summary',
          ),
          ...prev.activities,
        ],
      };
    });
  };

  const handleDeleteDocument = (docId: string) => {
    setState((prev) => {
      const nextDocs = prev.documents.filter((d) => d.id !== docId);
      if (selectedDocId === docId) {
        setSelectedDocId(nextDocs[0]?.id ?? '');
      }
      return {
        ...prev,
        documents: nextDocs,
        chatMessages: prev.chatMessages.filter((m) => m.documentId !== docId),
      };
    });
  };

  const handleSummarizeWithGemini = async (
    docId: string,
    language = 'English',
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = state.documents.find((d) => d.id === docId);
    if (!target || !target.content.trim()) {
      return {
        ok: false,
        error: 'Add lecture notes to this document before generating a summary.',
      };
    }

    try {
      const summary = await summarizeDocumentAsync(target.content, language);
      setState((prev) => {
        const currentDoc = prev.documents.find((d) => d.id === docId);
        if (!currentDoc) return prev;
        return {
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId ? { ...d, summary, status: 'Summarized' } : d,
          ),
          activities: [
            makeActivity(
              'Generated Gemini Summary',
              `${currentDoc.title} (${language})`,
              currentDoc.courseCode,
              'summary',
            ),
            ...prev.activities,
          ],
        };
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to generate summary from Gemini API.',
      };
    }
  };

  const handleUseOfflineSummary = (docId: string) => {
    setState((prev) => {
      const target = prev.documents.find((d) => d.id === docId);
      if (!target || !target.content.trim()) return prev;
      const summary = generateSummaryFromText(target.content);
      return {
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, summary, status: 'Summarized' } : d,
        ),
        activities: [
          makeActivity(
            'Generated Offline Summary',
            target.title,
            target.courseCode,
            'summary',
          ),
          ...prev.activities,
        ],
      };
    });
  };

  const handleSendMessage = async (
    docId: string,
    question: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const targetDoc = state.documents.find((d) => d.id === docId);
    if (!targetDoc) {
      return { ok: false, error: 'Selected document could not be found.' };
    }

    const docHistory = state.chatMessages.filter((m) => m.documentId === docId);

    try {
      const result = await askDocumentAsync(targetDoc, question, docHistory);
      const now = new Date().toISOString();
      const contextNote =
        result.contextMode === 'chunked' &&
        result.chunksUsed &&
        result.totalChunks
          ? `Searched ${result.chunksUsed} of ${result.totalChunks} relevant sections of this long document.`
          : undefined;

      setState((prev) => ({
        ...prev,
        chatMessages: [
          ...prev.chatMessages,
          {
            id: `msg-u-${Date.now()}`,
            documentId: docId,
            role: 'user',
            content: question,
            timestamp: now,
          },
          {
            id: `msg-a-${Date.now() + 1}`,
            documentId: docId,
            role: 'assistant',
            content: result.answer,
            excerpt: result.excerpt,
            timestamp: now,
            sourceMode: 'gemini',
            foundInDocument: result.foundInDocument,
            contextNote,
          },
        ],
      }));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reach Gemini Q&A endpoint.',
      };
    }
  };

  const handleSaveQuizAttempt = (attempt: QuizAttempt) => {
    setState((prev) => {
      const updatedLogs = prev.dailyLogs.map((log, idx) =>
        idx === prev.dailyLogs.length - 1
          ? {
              ...log,
              quizzesCompleted: log.quizzesCompleted + 1,
              hours: Number((log.hours + attempt.durationSeconds / 3600).toFixed(2)),
            }
          : log,
      );
      return {
        ...prev,
        quizAttempts: [...prev.quizAttempts, attempt],
        dailyLogs: updatedLogs,
        activities: [
          makeActivity(
            `Completed ${attempt.courseCode} Quiz`,
            `Scored ${attempt.scorePercent}% (${attempt.correctCount}/${attempt.totalQuestions}) on ${attempt.documentTitle}`,
            attempt.courseCode,
            'quiz',
          ),
          ...prev.activities,
        ],
      };
    });
  };

  const handleToggleMastered = (cardId: string) => {
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              mastered: !card.mastered,
              reviewCount: card.reviewCount + 1,
              lastReviewedAt: new Date().toISOString(),
            }
          : card,
      ),
      dailyLogs: prev.dailyLogs.map((log, idx) =>
        idx === prev.dailyLogs.length - 1
          ? { ...log, cardsReviewed: log.cardsReviewed + 1 }
          : log,
      ),
    }));
  };

  const handleCreateCard = (card: Flashcard) => {
    setState((prev) => ({
      ...prev,
      flashcards: [card, ...prev.flashcards],
      activities: [
        makeActivity(
          'Created Flashcard',
          card.front,
          card.courseCode,
          'flashcards',
        ),
        ...prev.activities,
      ],
    }));
  };

  const handleGenerateCardsFromDoc = (docId: string): number => {
    const targetDoc = state.documents.find((d) => d.id === docId);
    if (!targetDoc) return 0;
    const generated = generateFlashcardsFromDocument(targetDoc, state.flashcards);
    if (generated.length === 0) return 0;
    setState((prev) => ({
      ...prev,
      flashcards: [...generated, ...prev.flashcards],
      activities: [
        makeActivity(
          'Extracted Flashcards',
          `Created ${generated.length} cards from ${targetDoc.title}`,
          targetDoc.courseCode,
          'flashcards',
        ),
        ...prev.activities,
      ],
    }));
    return generated.length;
  };

  const handleResetDemo = () => {
    const fresh = resetStudyState();
    setState(fresh);
    setSelectedDocId(fresh.documents[0]?.id ?? '');
  };

  if (activePage === 'landing') {
    return (
      <>
        <LandingPage onEnterWorkspace={(page) => handleNavigate(page ?? 'dashboard')} />
        <UploadModal
          isOpen={uploadOpen}
          onClose={() => setUploadOpen(false)}
          onAddDocument={handleAddDocument}
          existingDocuments={state.documents}
        />
      </>
    );
  }

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={(page) => handleNavigate(page)}
        onOpenUpload={() => setUploadOpen(true)}
        onResetDemoData={handleResetDemo}
        studentName={state.studentName}
        studentMajor={state.studentMajor}
        semesterLabel={state.semesterLabel}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            state={state}
            onNavigate={handleNavigate}
            onOpenUpload={() => setUploadOpen(true)}
          />
        )}
        {activePage === 'documents' && (
          <DocumentsPage
            documents={state.documents}
            onOpenUpload={() => setUploadOpen(true)}
            onUpdateNotes={handleUpdateNotes}
            onDeleteDocument={handleDeleteDocument}
            onNavigateWithDoc={handleNavigate}
          />
        )}
        {activePage === 'assistant' && (
          <AssistantPage
            documents={state.documents}
            selectedDocId={selectedDocId}
            onSelectDoc={setSelectedDocId}
            messages={state.chatMessages}
            onSendMessage={handleSendMessage}
            onSummarizeWithGemini={handleSummarizeWithGemini}
            onUseOfflineSummary={handleUseOfflineSummary}
            onOpenDocuments={() => handleNavigate('documents')}
          />
        )}
        {activePage === 'quizzes' && (
          <QuizzesPage
            documents={state.documents}
            language={language === 'ar' ? 'Arabic' : 'English'}
            initialDocId={selectedDocId}
            onSaveAttempt={handleSaveQuizAttempt}
            onOpenDocuments={() => handleNavigate('documents')}
          />
        )}
        {activePage === 'flashcards' && (
          <FlashcardsPage
            flashcards={state.flashcards}
            documents={state.documents}
            initialDocId={selectedDocId}
            onToggleMastered={handleToggleMastered}
            onCreateCard={handleCreateCard}
            onGenerateFromDoc={handleGenerateCardsFromDoc}
          />
        )}
        {activePage === 'progress' && (
          <ProgressPage
            state={state}
            onStartQuiz={(docId) => handleNavigate('quizzes', docId)}
          />
        )}
      </AppShell>

      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onAddDocument={handleAddDocument}
        existingDocuments={state.documents}
      />
    </>
  );
}
