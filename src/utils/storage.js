import bank from '../data/bank.json';

const SETS_KEY = 'quizletClone:sets';
const PROGRESS_PREFIX = 'quizletClone:progress:';
const ACTIVE_SET_KEY = 'quizletClone:activeSetId';
const SYNC_CODE_KEY = 'quizletClone:syncCode';

export const DEFAULT_SET = {
  id: 'pmg201c-default',
  title: 'Ôn tập PMG201c',
  description: 'Ngân hàng 277 câu hỏi ôn thi môn PMG201c kèm sơ đồ minh họa.',
  isDefault: true,
  createdAt: '2026-12-09T00:00:00.000Z',
  cards: bank.map((card, index) => ({
    ...card,
    id: `pmg201c-${index}`,
  })),
};

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadSets() {
  const customSets = safeReadJson(SETS_KEY, []);
  const validCustom = Array.isArray(customSets)
    ? customSets.filter((s) => s && typeof s.id === 'string' && Array.isArray(s.cards))
    : [];
  return [DEFAULT_SET, ...validCustom];
}

export function saveCustomSets(allSets) {
  const customOnly = allSets.filter((s) => !s.isDefault);
  safeWriteJson(SETS_KEY, customOnly);
}

export function loadActiveSetId() {
  try {
    return window.localStorage.getItem(ACTIVE_SET_KEY) || null;
  } catch {
    return null;
  }
}

export function saveActiveSetId(setId) {
  try {
    if (setId) window.localStorage.setItem(ACTIVE_SET_KEY, setId);
    else window.localStorage.removeItem(ACTIVE_SET_KEY);
  } catch {
    // Ignore
  }
}

export function loadSyncCode() {
  try {
    return window.localStorage.getItem(SYNC_CODE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSyncCode(code) {
  try {
    const clean = (code || '').trim().toLowerCase();
    if (clean) window.localStorage.setItem(SYNC_CODE_KEY, clean);
    else window.localStorage.removeItem(SYNC_CODE_KEY);
  } catch {
    // Ignore
  }
}

export function createEmptyProgress() {
  return {
    masteredIds: [],
    starredIds: [],
    session: null,
  };
}

export function loadProgress(setId) {
  const data = safeReadJson(`${PROGRESS_PREFIX}${setId}`, null);
  if (!data || typeof data !== 'object') return createEmptyProgress();
  return {
    masteredIds: Array.isArray(data.masteredIds) ? data.masteredIds : [],
    starredIds: Array.isArray(data.starredIds) ? data.starredIds : [],
    session: data.session && typeof data.session === 'object' ? data.session : null,
  };
}

export function saveProgress(setId, progress) {
  safeWriteJson(`${PROGRESS_PREFIX}${setId}`, progress);
}

export function deleteProgress(setId) {
  try {
    window.localStorage.removeItem(`${PROGRESS_PREFIX}${setId}`);
  } catch {
    // Ignore
  }
}

export function loadAllProgressSummary(sets) {
  const summary = {};
  for (const set of sets) {
    const prog = loadProgress(set.id);
    summary[set.id] = {
      masteredCount: prog.masteredIds.length,
      starredCount: prog.starredIds.length,
      inProgress: Boolean(prog.session?.started && prog.session?.results?.length > 0),
    };
  }
  return summary;
}
