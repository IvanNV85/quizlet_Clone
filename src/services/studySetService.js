import { supabase } from '../lib/supabase';
import { DEFAULT_SET } from '../utils/storage';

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

/* ---------------- Sync-Code Progress (No Login Required) ---------------- */

export async function fetchSyncProgress(syncCode, setId) {
  const code = (syncCode || '').trim().toLowerCase();
  if (!supabase || !code) return null;
  const { data, error } = await supabase
    .from('sync_progress')
    .select('mastered_ids, starred_ids, session')
    .eq('sync_code', code)
    .eq('set_id', setId)
    .maybeSingle();

  if (error || !data) return null;
  return {
    masteredIds: Array.isArray(data.mastered_ids) ? data.mastered_ids : [],
    starredIds: Array.isArray(data.starred_ids) ? data.starred_ids : [],
    session: data.session && typeof data.session === 'object' ? data.session : null,
  };
}

export async function saveSyncProgress(syncCode, setId, progress) {
  const code = (syncCode || '').trim().toLowerCase();
  if (!supabase || !code) return { ok: true };
  const { error } = await supabase.from('sync_progress').upsert(
    {
      sync_code: code,
      set_id: setId,
      mastered_ids: progress.masteredIds || [],
      starred_ids: progress.starredIds || [],
      session: progress.session || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'sync_code,set_id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchAllSyncProgressSummary(syncCode) {
  const code = (syncCode || '').trim().toLowerCase();
  if (!supabase || !code) return null;
  const { data, error } = await supabase
    .from('sync_progress')
    .select('set_id, mastered_ids, starred_ids, session')
    .eq('sync_code', code);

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
