import { INITIAL_STUDY_STATE } from '../data/demoData';
import type { StudyState } from '../types/study';

const STORAGE_KEY = 'studymate_ai_workspace_v1';

export function loadStudyState(): StudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STUDY_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (!parsed.documents || !Array.isArray(parsed.documents)) {
      return INITIAL_STUDY_STATE;
    }
    return {
      ...INITIAL_STUDY_STATE,
      ...parsed,
    };
  } catch {
    return INITIAL_STUDY_STATE;
  }
}

export function saveStudyState(state: StudyState): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage is full. Consider deleting older documents to keep saving changes locally.'
        : 'Unable to persist workspace data to localStorage.',
    };
  }
}

export function resetStudyState(): StudyState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  return INITIAL_STUDY_STATE;
}
