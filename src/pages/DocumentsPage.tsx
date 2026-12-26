import React, { useMemo, useState } from 'react';
import {
  FileText,
  Layers,
  ListChecks,
  MessageSquareText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { countWords } from '../services/studyEngine';
import type { DocumentStatus, PageId, StudyDocument } from '../types/study';
import { formatShortDate } from '../utils/format';

interface DocumentsPageProps {
  documents: StudyDocument[];
  onOpenUpload: () => void;
  onUpdateNotes: (docId: string, content: string, summarize: boolean) => void;
  onDeleteDocument: (docId: string) => void;
  onNavigateWithDoc: (page: PageId, docId: string) => void;
}

const STATUS_FILTERS: ('All' | DocumentStatus)[] = [
  'All',
  'Summarized',
  'Ready',
  'Needs Notes',
];

export const DocumentsPage: React.FC<DocumentsPageProps> = ({
  documents,
  onOpenUpload,
  onUpdateNotes,
  onDeleteDocument,
  onNavigateWithDoc,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(
    documents[0]?.id ?? null,
  );
  const [draftNotes, setDraftNotes] = useState('');
  const [editingNotesFor, setEditingNotesFor] = useState<string | null>(null);

  const courses = useMemo(
    () => ['All', ...Array.from(new Set(documents.map((d) => d.courseCode)))],
    [documents],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (statusFilter !== 'All' && doc.status !== statusFilter) return false;
      if (courseFilter !== 'All' && doc.courseCode !== courseFilter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.courseCode.toLowerCase().includes(q) ||
        doc.courseName.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q)
      );
    });
  }, [documents, searchQuery, statusFilter, courseFilter]);

  const activeDoc =
    documents.find((d) => d.id === selectedId) ?? filtered[0] ?? null;

  const startEditingNotes = (doc: StudyDocument) => {
    setEditingNotesFor(doc.id);
    setDraftNotes(doc.content);
  };

  const handleSaveNotes = (docId: string, summarize: boolean) => {
    onUpdateNotes(docId, draftNotes.trim(), summarize);
    setEditingNotesFor(null);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            My Documents
          </h1>
          <p className="text-sm text-[#8D9CBD] mt-1">
            Organize lecture PDFs, transcripts, and notes across your semester.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Document</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#6F80A3] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, file name, or course code..."
            className="w-full rounded-lg border border-white/[0.1] bg-[#10192E] ps-9 pe-3.5 py-2 text-sm text-white placeholder-[#657599] focus:border-[#4F7DF3] focus:outline-none"
            aria-label="Search documents"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1528] border border-white/[0.07]"
            role="tablist"
            aria-label="Filter by document status"
          >
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#1D2B4C] text-white'
                    : 'text-[#8D9CBD] hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by course"
            className="rounded-lg border border-white/[0.1] bg-[#10192E] px-3 py-2 text-xs font-medium text-[#D6DEF2] focus:border-[#4F7DF3] focus:outline-none cursor-pointer"
          >
            {courses.map((code) => (
              <option key={code} value={code}>
                {code === 'All' ? 'All courses' : code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split: Table + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 rounded-xl border border-white/[0.08] bg-[#10192E] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText className="w-8 h-8 text-[#56668A] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">
                No matching documents
              </p>
              <p className="text-xs text-[#8494B5] mt-1 mb-4">
                Try adjusting your filters or upload a new lecture handout.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setCourseFilter('All');
                }}
                className="text-xs font-medium text-[#9EB7FF] hover:text-white cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-[#7F8FAF]">
                    <th className="py-3 ps-5 pe-3">Document</th>
                    <th className="py-3 px-3 whitespace-nowrap">Course</th>
                    <th className="py-3 px-3 whitespace-nowrap text-end">Pages</th>
                    <th className="py-3 ps-3 pe-5 whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((doc) => {
                    const isSelected = activeDoc?.id === doc.id;
                    return (
                      <tr
                        key={doc.id}
                        onClick={() => {
                          setSelectedId(doc.id);
                          setEditingNotesFor(null);
                        }}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#172544]'
                            : 'hover:bg-white/[0.025]'
                        }`}
                      >
                        <td className="py-3.5 ps-5 pe-3 min-w-[200px]">
                          <p data-no-translate className="text-sm font-medium text-white truncate max-w-[300px]">
                            {doc.title}
                          </p>
                          <p className="text-xs text-[#7D8CAE] mt-0.5 truncate max-w-[300px]">
                            {doc.fileName} · {doc.fileSizeLabel}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#B6C4E3] whitespace-nowrap">
                          {doc.courseCode}
                        </td>
                        <td className="py-3.5 px-3 text-xs font-mono text-[#B6C4E3] text-end tabular-nums whitespace-nowrap">
                          {doc.pages}
                        </td>
                        <td className="py-3.5 ps-3 pe-5 text-xs whitespace-nowrap">
                          <span
                            className={
                              doc.status === 'Summarized'
                                ? 'text-[#7DA4FF]'
                                : doc.status === 'Ready'
                                  ? 'text-[#B9C5E2]'
                                  : 'text-[#EAB308]'
                            }
                          >
                            {doc.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Document Details Inspector */}
        <aside className="xl:col-span-5 rounded-xl border border-white/[0.08] bg-[#10192E] p-6">
          {!activeDoc ? (
            <p className="text-sm text-[#8D9CBD]">
              Select a document from the list to inspect its metadata and notes.
            </p>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs text-[#8D9CBD]">
                  {activeDoc.courseCode} · {activeDoc.fileType} · Added{' '}
                  {formatShortDate(activeDoc.uploadedAt)}
                </p>
                <h2 data-no-translate className="font-display text-lg font-semibold text-white mt-1.5">
                  {activeDoc.title}
                </h2>
                <p className="text-xs text-[#7D8CAE] mt-1">
                  {activeDoc.courseName}
                </p>
              </div>

              <div className="grid grid-cols-3 py-3 border-y border-white/[0.07] text-xs">
                <div>
                  <p className="text-[#7D8CAE]">Pages</p>
                  <p className="font-mono text-sm text-white mt-0.5 tabular-nums">
                    {activeDoc.pages}
                  </p>
                </div>
                <div>
                  <p className="text-[#7D8CAE]">Words</p>
                  <p className="font-mono text-sm text-white mt-0.5 tabular-nums">
                    {activeDoc.wordCount}
                  </p>
                </div>
                <div>
                  <p className="text-[#7D8CAE]">Status</p>
                  <p className="text-sm text-white mt-0.5">{activeDoc.status}</p>
                </div>
              </div>

              {/* Action shortcuts */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateWithDoc('assistant', activeDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateWithDoc('quizzes', activeDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D6DEF2] border border-white/[0.12] hover:border-white/[0.24] rounded-lg transition-colors cursor-pointer"
                >
                  <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateWithDoc('flashcards', activeDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D6DEF2] border border-white/[0.12] hover:border-white/[0.24] rounded-lg transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Flashcards</span>
                </button>
              </div>

              {/* Notes Editor / Preview */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-medium text-[#B2C0DF]">
                    Lecture Text &amp; Notes
                  </h3>
                  {editingNotesFor !== activeDoc.id && (
                    <button
                      type="button"
                      onClick={() => startEditingNotes(activeDoc)}
                      className="text-xs font-medium text-[#9EB7FF] hover:text-white cursor-pointer"
                    >
                      {activeDoc.content ? 'Edit notes' : 'Add notes'}
                    </button>
                  )}
                </div>

                {editingNotesFor === activeDoc.id ? (
                  <div className="space-y-3">
                    <textarea
                      rows={6}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Paste extracted lecture notes here..."
                      className="w-full rounded-lg border border-white/[0.12] bg-[#0B1222] px-3 py-2 text-xs leading-relaxed text-white focus:border-[#4F7DF3] focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#7D8CAE] tabular-nums">
                        {countWords(draftNotes)} words
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNotesFor(null)}
                          className="px-3 py-1.5 text-xs text-[#9BA8C7] hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveNotes(activeDoc.id, true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-md cursor-pointer"
                        >
                          Save &amp; Summarize
                        </button>
                      </div>
                    </div>
                  </div>
                ) : activeDoc.content ? (
                  <p data-no-translate className="text-xs leading-relaxed text-[#A1AECB] line-clamp-6 whitespace-pre-line">
                    {activeDoc.content}
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-[#8D9CBD]">
                    No lecture text attached yet. Paste notes to enable local
                    summaries, grounded Q&amp;A, and automatic flashcard extraction.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between">
                <span className="text-xs text-[#6F80A3] truncate max-w-[200px]">
                  {activeDoc.fileName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDocument(activeDoc.id);
                    if (selectedId === activeDoc.id) {
                      setSelectedId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[#9EAAC5] hover:text-[#F87171] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
