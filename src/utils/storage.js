import bank from '../data/bank.json';
import { supabase } from '../lib/supabase';

const SETS_KEY = 'quizletClone:sets';
const PROGRESS_PREFIX = 'quizletClone:progress:';
const ACTIVE_SET_KEY = 'quizletClone:activeSetId';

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

/* ---------------- Supabase Remote Sync ---------------- */

export async function fetchRemoteSets() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('study_sets')
    .select('id, title, description, cards, owner_id, is_public, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Supabase fetchRemoteSets error:', error.message);
    return null;
  }

  const remoteCustom = (data || [])
    .filter((row) => row && row.id !== DEFAULT_SET.id && Array.isArray(row.cards))
    .map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description || '',
      cards: row.cards,
      ownerId: row.owner_id || null,
      isPublic: row.is_public !== false,
      isDefault: false,
      createdAt: row.created_at,
    }));

  return [DEFAULT_SET, ...remoteCustom];
}

export async function upsertRemoteSet(studySet, userId) {
  if (!supabase || studySet.isDefault) return { ok: true };
  const payload = {
    id: studySet.id,
    title: studySet.title,
    description: studySet.description || '',
    cards: studySet.cards,
    owner_id: userId || null,
    is_public: true,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('study_sets').upsert(payload, { onConflict: 'id' });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function deleteRemoteSet(setId) {
  if (!supabase) return { ok: true };
  const { error } = await supabase.from('study_sets').delete().eq('id', setId);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function fetchRemoteProgress(userId, setId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('user_progress')
    .select('mastered_ids, starred_ids, session')
    .eq('user_id', userId)
    .eq('set_id', setId)
    .maybeSingle();

  if (error || !data) return null;
  return {
    masteredIds: Array.isArray(data.mastered_ids) ? data.mastered_ids : [],
    starredIds: Array.isArray(data.starred_ids) ? data.starred_ids : [],
    session: data.session && typeof data.session === 'object' ? data.session : null,
  };
}

export async function saveRemoteProgress(userId, setId, progress) {
  if (!supabase || !userId) return;
  await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      set_id: setId,
      mastered_ids: progress.masteredIds || [],
      starred_ids: progress.starredIds || [],
      session: progress.session || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,set_id' }
  );
}

export async function fetchAllRemoteProgressSummary(userId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('user_progress')
    .select('set_id, mastered_ids, starred_ids, session')
    .eq('user_id', userId);

  if (error || !data) return null;
  const summary = {};
  for (const row of data) {
    summary[row.set_id] = {
      masteredCount: Array.isArray(row.mastered_ids) ? row.mastered_ids.length : 0,
      starredCount: Array.isArray(row.starred_ids) ? row.starred_ids.length : 0,
      inProgress: Boolean(row.session?.started && row.session?.results?.length > 0),
    };
  }
  return summary;
}
