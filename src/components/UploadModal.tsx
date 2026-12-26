import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import {
  countWords,
  extractPdfTextAsync,
  generateSummaryFromText,
} from '../services/studyEngine';
import type { StudyDocument } from '../types/study';
import { formatFileSize } from '../utils/format';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDocument: (doc: StudyDocument) => void;
  existingDocuments?: StudyDocument[];
}

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_TEXT_BYTES = 2 * 1024 * 1024; // 2 MB
const SUPPORTED_EXT_RE = /\.(pdf|txt|md)$/i;

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onAddDocument,
  existingDocuments = [],
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedPages, setExtractedPages] = useState<number | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<
    'idle' | 'success' | 'error'
  >('idle');
  const [autoSummarize, setAutoSummarize] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setTitle('');
    setCourseCode('');
    setCourseName('');
    setContent('');
    setSelectedFile(null);
    setExtractedPages(null);
    setIsExtracting(false);
    setExtractionStatus('idle');
    setAutoSummarize(true);
    setErrorMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (isExtracting) return;
    resetForm();
    onClose();
  };

  const readTextFile = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Could not read file contents as text.'));
        }
      };
      reader.onerror = () => {
        reject(new Error('Failed to read the selected file from disk.'));
      };
      reader.readAsText(file, 'utf-8');
    });

  const handleFilePicked = async (file: File) => {
    setErrorMsg('');
    setExtractionStatus('idle');
    setExtractedPages(null);

    const lower = file.name.toLowerCase();
    if (!SUPPORTED_EXT_RE.test(lower)) {
      setSelectedFile(null);
      setContent('');
      setExtractionStatus('error');
      setErrorMsg(
        `Unsupported file format "${file.name}". Please upload a PDF, TXT, or MD file.`,
      );
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setContent('');
      setExtractionStatus('error');
      setErrorMsg('The selected file is empty (0 bytes). Please choose a non-empty file.');
      return;
    }

    const isPdf = lower.endsWith('.pdf');
    const maxBytes = isPdf ? MAX_PDF_BYTES : MAX_TEXT_BYTES;
    if (file.size > maxBytes) {
      setSelectedFile(null);
      setContent('');
      setExtractionStatus('error');
      setErrorMsg(
        `"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit for ${isPdf ? 'PDF' : 'TXT/MD'} files.`,
      );
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(SUPPORTED_EXT_RE, '').replace(/[_-]+/g, ' '));
    }

    setIsExtracting(true);
    try {
      if (isPdf) {
        const result = await extractPdfTextAsync(file);
        setContent(result.text);
        setExtractedPages(result.pages);
        setExtractionStatus('success');
      } else {
        const text = await readTextFile(file);
        const trimmed = text.trim();
        if (!trimmed) {
          setContent('');
          setExtractionStatus('error');
          setErrorMsg(
            `"${file.name}" contains no readable text. Please choose another file or paste notes manually.`,
          );
          return;
        }
        setContent(text);
        setExtractedPages(Math.max(1, Math.ceil(countWords(trimmed) / 260)));
        setExtractionStatus('success');
      }
    } catch (err) {
      setContent('');
      setExtractedPages(null);
      setExtractionStatus('error');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to extract text from the selected file.',
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isExtracting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFilePicked(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isExtracting) return;

    const cleanTitle = title.trim();
    const cleanCode = courseCode.trim().toUpperCase();

    if (!cleanTitle) {
      setErrorMsg('Enter a title for this study material.');
      return;
    }
    if (!cleanCode) {
      setErrorMsg('Enter a course code (for example, CS 301).');
      return;
    }

    const trimmedContent = content.trim();
    if (selectedFile && !trimmedContent) {
      setErrorMsg(
        'No extracted text is available to save. Fix the file error above or paste lecture notes manually before saving.',
      );
      return;
    }

    if (!trimmedContent) {
      setErrorMsg('Attach a readable PDF, TXT, or MD file, or paste lecture notes.');
      return;
    }

    const fileExt = selectedFile?.name.toLowerCase().endsWith('.md')
      ? 'MD'
      : selectedFile?.name.toLowerCase().endsWith('.txt')
        ? 'TXT'
        : selectedFile?.name.toLowerCase().endsWith('.pdf')
          ? 'PDF'
          : 'Notes';

    const fileName =
      selectedFile?.name ||
      `${cleanCode.replace(/\s+/g, '')}_${cleanTitle
        .replace(/[^a-zA-Z0-9\u0600-\u06FF]+/g, '_')
        .slice(0, 28)}.txt`;

    // Prevent exact duplicate document records
    const isDuplicate = existingDocuments.some(
      (doc) =>
        doc.courseCode.toUpperCase() === cleanCode &&
        (doc.title.trim().toLowerCase() === cleanTitle.toLowerCase() ||
          (selectedFile &&
            doc.fileName.toLowerCase() === selectedFile.name.toLowerCase() &&
            doc.content.length === trimmedContent.length)),
    );
    if (isDuplicate) {
      setErrorMsg(
        `A document matching "${cleanTitle}" (${cleanCode}) already exists in My Documents.`,
      );
      return;
    }

    const wordCount = countWords(trimmedContent);
    const pages =
      extractedPages ?? Math.max(1, Math.ceil(wordCount / 260) || 1);

    const summary = autoSummarize
      ? generateSummaryFromText(trimmedContent)
      : undefined;

    const newDoc: StudyDocument = {
      id: `doc-${Date.now()}`,
      title: cleanTitle,
      courseCode: cleanCode,
      courseName: courseName.trim() || `${cleanCode} Course Material`,
      fileName,
      fileSizeLabel: selectedFile
        ? formatFileSize(selectedFile.size)
        : formatFileSize(Math.max(1024, trimmedContent.length * 2)),
      fileType: fileExt,
      pages,
      wordCount,
      uploadedAt: new Date().toISOString(),
      status: summary ? 'Summarized' : 'Ready',
      content: trimmedContent,
      summary,
    };

    onAddDocument(newDoc);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/[0.1] bg-[#0F172A] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2
              id="upload-modal-title"
              className="font-display text-lg font-semibold text-white"
            >
              Upload Study Material
            </h2>
            <p className="text-xs text-[#8D9CBD] mt-0.5">
              Attach a text-based PDF, TXT, or Markdown file, or paste lecture notes directly.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isExtracting}
            className="p-2 text-[#8D9CBD] hover:text-white rounded-lg cursor-pointer disabled:opacity-40"
            aria-label="Close upload dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isExtracting) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!isExtracting) fileInputRef.current?.click();
            }}
            className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
              isExtracting
                ? 'border-[#4F7DF3]/50 bg-[#4F7DF3]/5 cursor-wait'
                : isDragging
                  ? 'border-[#4F7DF3] bg-[#4F7DF3]/10 cursor-pointer'
                  : 'border-white/[0.16] bg-[#0B1222] hover:border-white/[0.3] cursor-pointer'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFilePicked(file);
              }}
            />
            {isExtracting ? (
              <div className="space-y-1.5">
                <Loader2
                  className="w-6 h-6 text-[#6D93F8] mx-auto animate-spin"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-white">
                  Extracting readable text from {selectedFile?.name}...
                </p>
                <p className="text-xs text-[#8D9CBD]">
                  Parsing pages on the server. Please wait.
                </p>
              </div>
            ) : (
              <>
                <FileUp
                  className="w-6 h-6 text-[#6D93F8] mx-auto mb-2"
                  aria-hidden="true"
                />
                {selectedFile ? (
                  <div>
                    <p className="text-sm font-medium text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-[#8D9CBD] mt-0.5 tabular-nums">
                      {formatFileSize(selectedFile.size)}
                      {extractionStatus === 'success' && (
                        <>
                          {' · '}
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 inline" aria-hidden="true" />
                            Extracted {countWords(content)} words
                            {extractedPages ? ` (${extractedPages} pages)` : ''}
                          </span>
                        </>
                      )}
                      {extractionStatus === 'error' && (
                        <span className="text-rose-300">
                          {' · Extraction failed — see error below'}
                        </span>
                      )}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-[#D6DEF2]">
                      Drop a PDF, TXT, or Markdown file here
                    </p>
                    <p className="text-xs text-[#8494B5] mt-1">
                      Or click to browse (max 15 MB PDF / 2 MB TXT or MD)
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="upload-title"
                className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
              >
                Lecture Title
              </label>
              <input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Week 10 — Neural Networks"
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B1222] px-3 py-2 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="upload-course-code"
                className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
              >
                Course Code
              </label>
              <input
                id="upload-course-code"
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="e.g. CS 410"
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B1222] px-3 py-2 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="upload-course-name"
              className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
            >
              Course Name (optional)
            </label>
            <input
              id="upload-course-name"
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="e.g. Applied Machine Learning"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1222] px-3 py-2 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="upload-content"
                className="block text-xs font-medium text-[#B2C0DF]"
              >
                Lecture Notes / Extracted Text
              </label>
              <span className="text-xs text-[#7D8CAE] tabular-nums">
                {countWords(content)} words
              </span>
            </div>
            <textarea
              id="upload-content"
              rows={5}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (e.target.value.trim() && extractionStatus === 'error') {
                  setErrorMsg('');
                }
              }}
              placeholder="Extracted text from your uploaded PDF, TXT, or MD file will appear here. You can also paste lecture notes directly."
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1222] px-3 py-2.5 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none resize-y"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#B2C0DF] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSummarize}
              onChange={(e) => setAutoSummarize(e.target.checked)}
              className="w-4 h-4 rounded border-white/20 bg-[#0B1222] accent-[#4F7DF3]"
            />
            <span>Run local text summary and term extraction on save</span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 text-rose-400 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={handleClose}
              disabled={isExtracting}
              className="px-4 py-2 text-xs font-medium text-[#A4B1CE] hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isExtracting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
            >
              {isExtracting && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isExtracting ? 'Extracting...' : 'Save Document'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
