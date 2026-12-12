import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import {
  deleteRemoteSet,
  fetchAllRemoteProgressSummary,
  fetchAllSyncProgressSummary,
  fetchRemoteSets,
  upsertRemoteSet,
} from '../services/studySetService';
import { parseImportedJson } from '../utils/importExport';
import { deleteProgress, loadSets, saveCustomSets } from '../utils/storage';

export function useStudySets(syncCode = '') {
  const [sets, setSets] = useState(() => loadSets());
  const [user, setUser] = useState(null);
  const [syncNotice, setSyncNotice] = useState(() => supabaseConfigError || '');
  const [remoteSummary, setRemoteSummary] = useState({});

  // Listen to Supabase auth session
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Sync remote study sets & user progress summary on load or auth change
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    fetchRemoteSets().then((remoteSets) => {
      if (cancelled || !remoteSets) return;
      setSets(remoteSets);
      saveCustomSets(remoteSets);
    });

    if (user?.id) {
      fetchAllRemoteProgressSummary(user.id).then((summary) => {
        if (!cancelled && summary) setRemoteSummary(summary);
      });
    } else if (syncCode) {
      fetchAllSyncProgressSummary(syncCode).then((summary) => {
        if (!cancelled && summary) setRemoteSummary(summary);
      });
    } else {
      setRemoteSummary({});
    }

    return () => {
      cancelled = true;
    };
  }, [user, syncCode]);

  const saveSet = async (savedSet) => {
    setSyncNotice('');
    setSets((prev) => {
      const exists = prev.some((s) => s.id === savedSet.id);
      const next = exists
        ? prev.map((s) => (s.id === savedSet.id ? savedSet : s))
        : [...prev, savedSet];
      saveCustomSets(next);
      return next;
    });

    if (isSupabaseConfigured) {
      const res = await upsertRemoteSet(savedSet, user?.id);
      if (!res.ok) {
        setSyncNotice('Đã lưu trên máy này. Hãy đăng nhập để đồng bộ bộ thẻ lên cloud.');
      }
    }
  };

  const removeSet = async (setId) => {
    setSyncNotice('');
    deleteProgress(setId);
    setSets((prev) => {
      const next = prev.filter((s) => s.id !== setId);
      saveCustomSets(next);
      return next;
    });

    if (isSupabaseConfigured) {
      const res = await deleteRemoteSet(setId);
      if (!res.ok) {
        setSyncNotice('Không thể xóa trên cloud (cần đăng nhập đúng tài khoản tạo bộ thẻ).');
      }
    }
  };

  const importJsonSet = async (jsonText, fallbackTitle) => {
    setSyncNotice('');
    const importedSet = parseImportedJson(jsonText, fallbackTitle);
    setSets((prev) => {
      const next = [...prev, importedSet];
      saveCustomSets(next);
      return next;
    });

    if (isSupabaseConfigured) {
      const res = await upsertRemoteSet(importedSet, user?.id);
      if (!res.ok) {
        setSyncNotice('Đã nhập trên máy này. Hãy đăng nhập để đồng bộ bộ thẻ lên cloud.');
      }
    }
  };

  return {
    sets,
    user,
    syncNotice,
    remoteSummary,
    saveSet,
    removeSet,
    importJsonSet,
  };
}
