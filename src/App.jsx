import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exactMatch } from './utils/quiz';
import {
  DEFAULT_ROUND_SIZE,
  buildNextRound,
  getMissedFromResults,
} from './utils/learnEngine';
import { isSupabaseConfigured, supabase, supabaseConfigError } from './lib/supabase';
import {
  deleteProgress,
  deleteRemoteSet,
  fetchAllRemoteProgressSummary,
  fetchRemoteProgress,
  fetchRemoteSets,
  loadActiveSetId,
  loadAllProgressSummary,
  loadProgress,
  loadSets,
  saveActiveSetId,
  saveCustomSets,
  saveProgress,
  saveRemoteProgress,
  upsertRemoteSet,
} from './utils/storage';
import { exportSetToJson, parseImportedJson } from './utils/importExport';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import Sidebar from './components/Sidebar';
import LibraryView from './components/LibraryView';
import SetOverview from './components/SetOverview';
import SetEditor from './components/SetEditor';
import ProgressBar from './components/ProgressBar';
import QuestionCard from './components/QuestionCard';
import RoundSummary from './components/RoundSummary';
import Controls from './components/Controls';

function buildStudyCards(cards) {
  if (cards.length <= 1) return cards;
  const allSingleAnswers = cards.map((c) => c.o[c.a[0]] ?? c.o[0]);

  return cards.map((card, idx) => {
    if (card.o.length > 1) return card;
    const distractors = [];
    for (let offset = 1; offset < cards.length && distractors.length < 3; offset++) {
      const candidate = allSingleAnswers[(idx + offset) % cards.length];
      if (candidate && candidate !== card.o[0] && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    return distractors.length > 0 ? { ...card, o: [card.o[0], ...distractors], a: [0] } : card;
  });
}

function serializeMapOfSets(map) {
  return [...map.entries()].map(([k, set]) => [k, [...set]]);
}

function deserializeMapOfSets(entries, maxLen) {
  const map = new Map();
  if (!Array.isArray(entries)) return map;
  for (const [k, arr] of entries) {
    if (Number.isInteger(k) && k >= 0 && k < maxLen && Array.isArray(arr)) {
      map.set(k, new Set(arr));
    }
  }
  return map;
}

export default function App() {
  const [sets, setSets] = useState(() => loadSets());
  const [activeSetId, setActiveSetId] = useState(() => {
    const savedId = loadActiveSetId();
    const initialSets = loadSets();
    return savedId && initialSets.some((s) => s.id === savedId) ? savedId : null;
  });
  const [activeView, setActiveView] = useState(() => {
    const savedId = loadActiveSetId();
    const initialSets = loadSets();
    return savedId && initialSets.some((s) => s.id === savedId) ? 'set-overview' : 'library';
  });
  const [editingSet, setEditingSet] = useState(null);
  const [progressVersion, setProgressVersion] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [homeSection, setHomeSection] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState(() => supabaseConfigError || '');
  const [remoteSummary, setRemoteSummary] = useState({});

  const activeSet = useMemo(
    () => sets.find((s) => s.id === activeSetId) || null,
    [sets, activeSetId]
  );

  const studyCards = useMemo(
    () => (activeSet ? buildStudyCards(activeSet.cards) : []),
    [activeSet]
  );

  const allQuestions = useMemo(
    () => studyCards.map((_, i) => i),
    [studyCards]
  );

  const [mode, setMode] = useState('learn');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleAnswers, setShuffleAnswers] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);

  const [roundSize, setRoundSize] = useState(DEFAULT_ROUND_SIZE);
  const [roundNumber, setRoundNumber] = useState(1);
  const [retryIndices, setRetryIndices] = useState([]);
  const [roundRetryIndices, setRoundRetryIndices] = useState([]);
  const [showRoundSummary, setShowRoundSummary] = useState(false);

  const [round, setRound] = useState([]);
  const [answerOrders, setAnswerOrders] = useState([]);
  const [results, setResults] = useState(() => new Map());
  const [selections, setSelections] = useState(() => new Map());
  const [index, setIndex] = useState(0);
  const [otherIndex, setOtherIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [masteredIds, setMasteredIds] = useState(() => new Set());
  const [starredIds, setStarredIds] = useState(() => new Set());
  const hydratedSetRef = useRef(null);

  const nextTimerRef = useRef(null);
  const questionRef = useRef(null);
  const retryRef = useRef(null);
  const nextRef = useRef(null);

  const clearPendingTimer = useCallback(() => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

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
    } else {
      setRemoteSummary({});
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Hydrate study state & progress whenever activeSet changes
  useEffect(() => {
    if (!activeSet) {
      hydratedSetRef.current = null;
      return;
    }

    const total = studyCards.length;
    const saved = loadProgress(activeSet.id);
    setMasteredIds(new Set(saved.masteredIds));
    setStarredIds(new Set(saved.starredIds));

    const s = saved.session;
    const savedMastered = new Set(saved.masteredIds);
    if (s && Array.isArray(s.round) && s.round.length > 0 && s.round.every((q) => q >= 0 && q < total)) {
      setMode(s.mode === 'flash' ? 'flash' : 'learn');
      setShuffleQuestions(Boolean(s.shuffleQuestions));
      setShuffleAnswers(Boolean(s.shuffleAnswers));
      setStarredOnly(Boolean(s.starredOnly));
      setRoundSize(Number(s.roundSize) || DEFAULT_ROUND_SIZE);
      setRoundNumber(Number(s.roundNumber) || 1);
      setRetryIndices(Array.isArray(s.retryIndices) ? s.retryIndices : []);
      setRoundRetryIndices(Array.isArray(s.roundRetryIndices) ? s.roundRetryIndices : []);
      setShowRoundSummary(Boolean(s.showRoundSummary));
      setRound(s.round);
      setAnswerOrders(Array.isArray(s.answerOrders) ? s.answerOrders : []);
      setResults(new Map(Array.isArray(s.results) ? s.results : []));
      setSelections(deserializeMapOfSets(s.selections, total));
      setIndex(Math.min(Math.max(0, s.index || 0), s.round.length - 1));
      setOtherIndex(Math.min(Math.max(0, s.otherIndex || 0), Math.max(0, total - 1)));
      setFlipped(false);
    } else {
      const initialRound = buildNextRound(studyCards, savedMastered, [], DEFAULT_ROUND_SIZE);
      setMode('learn');
      setShuffleQuestions(false);
      setShuffleAnswers(false);
      setStarredOnly(false);
      setRoundSize(DEFAULT_ROUND_SIZE);
      setRoundNumber(1);
      setRetryIndices([]);
      setRoundRetryIndices([]);
      setShowRoundSummary(false);
      setRound(initialRound.length > 0 ? initialRound : studyCards.map((_, i) => i));
      setAnswerOrders([]);
      setResults(new Map());
      setSelections(new Map());
      setIndex(0);
      setOtherIndex(0);
      setFlipped(false);
    }

    hydratedSetRef.current = activeSet.id;
  }, [activeSet, studyCards]);

  // Persist progress & session to localStorage
  useEffect(() => {
    if (!activeSet || hydratedSetRef.current !== activeSet.id) return;

    const progressPayload = {
      masteredIds: [...masteredIds],
      starredIds: [...starredIds],
      session: {
        mode,
        started: true,
        shuffleQuestions,
        shuffleAnswers,
        starredOnly,
        roundSize,
        roundNumber,
        retryIndices,
        roundRetryIndices,
        showRoundSummary,
        round,
        answerOrders,
        results: [...results.entries()],
        selections: serializeMapOfSets(selections),
        index,
        otherIndex,
      },
    };

    saveProgress(activeSet.id, progressPayload);
    setProgressVersion((v) => v + 1);

    if (!user?.id) return;
    const syncTimer = setTimeout(() => {
      saveRemoteProgress(user.id, activeSet.id, progressPayload);
    }, 600);
    return () => clearTimeout(syncTimer);
  }, [
    activeSet,
    user,
    masteredIds,
    starredIds,
    mode,
    shuffleQuestions,
    shuffleAnswers,
    starredOnly,
    roundSize,
    roundNumber,
    retryIndices,
    roundRetryIndices,
    showRoundSummary,
    round,
    answerOrders,
    results,
    selections,
    index,
    otherIndex,
  ]);

  // Load remote progress for activeSet when signed in
  useEffect(() => {
    if (!activeSet || !user?.id) return;
    let cancelled = false;
    fetchRemoteProgress(user.id, activeSet.id).then((remote) => {
      if (cancelled || !remote) return;
      saveProgress(activeSet.id, remote);
      setMasteredIds(new Set(remote.masteredIds));
      setStarredIds(new Set(remote.starredIds));
      setProgressVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [activeSet, user]);

  const progressSummary = useMemo(() => {
    const localSummary = loadAllProgressSummary(sets);
    if (!user?.id) return localSummary;
    const merged = { ...localSummary };
    for (const [setId, item] of Object.entries(remoteSummary)) {
      const local = merged[setId];
      if (!local || item.masteredCount >= local.masteredCount) {
        merged[setId] = item;
      }
    }
    return merged;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sets, progressVersion, user, remoteSummary]);

  const isLearn = mode === 'learn';
  const flashQuestions = useMemo(() => {
    if (!starredOnly || starredIds.size === 0) return allQuestions;
    const filtered = allQuestions.filter((qIdx) => starredIds.has(studyCards[qIdx]?.id));
    return filtered.length > 0 ? filtered : allQuestions;
  }, [starredOnly, starredIds, allQuestions, studyCards]);

  const questions = isLearn ? round : flashQuestions;
  const safeIndex = Math.min(index, Math.max(0, questions.length - 1));
  const question = questions[safeIndex];
  const item = studyCards[question];

  const go = useCallback(
    (to, focusQuestion = false) => {
      if (to < 0 || to >= questions.length || to === safeIndex) return;
      clearPendingTimer();
      setIndex(to);
      setFlipped(false);
      if (focusQuestion) {
        requestAnimationFrame(() => questionRef.current?.focus());
      }
    },
    [questions.length, safeIndex, clearPendingTimer]
  );

  const handleSelectSet = (setId) => {
    clearPendingTimer();
    setActiveSetId(setId);
    saveActiveSetId(setId);
    setActiveView('set-overview');
  };

  const handleBackToLibrary = () => {
    clearPendingTimer();
    saveActiveSetId(null);
    setActiveSetId(null);
    setEditingSet(null);
    setActiveView('library');
  };

  const handleSaveSet = async (savedSet) => {
    setSyncNotice('');
    setSets((prev) => {
      const exists = prev.some((s) => s.id === savedSet.id);
      const next = exists
        ? prev.map((s) => (s.id === savedSet.id ? savedSet : s))
        : [...prev, savedSet];
      saveCustomSets(next);
      return next;
    });
    setEditingSet(null);
    setActiveView('library');

    if (isSupabaseConfigured) {
      const res = await upsertRemoteSet(savedSet, user?.id);
      if (!res.ok) {
        setSyncNotice('Đã lưu trên máy này. Hãy đăng nhập để đồng bộ bộ thẻ lên cloud.');
      }
    }
  };

  const handleDeleteSet = async (setId) => {
    setSyncNotice('');
    deleteProgress(setId);
    setSets((prev) => {
      const next = prev.filter((s) => s.id !== setId);
      saveCustomSets(next);
      return next;
    });
    if (activeSetId === setId) {
      handleBackToLibrary();
    }
    if (isSupabaseConfigured) {
      const res = await deleteRemoteSet(setId);
      if (!res.ok) {
        setSyncNotice('Không thể xóa trên cloud (cần đăng nhập đúng tài khoản tạo bộ thẻ).');
      }
    }
  };

  const handleImportJsonFile = async (jsonText, fallbackTitle) => {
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

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    clearPendingTimer();
    setMode(nextMode);
    setIndex(otherIndex);
    setOtherIndex(safeIndex);
    setFlipped(false);
  };

  const handleToggleStarById = (cardId) => {
    if (!cardId) return;
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };

  const handleToggleStar = () => {
    if (!item) return;
    handleToggleStarById(item.id);
  };

  const handleResetProgress = () => {
    if (!activeSet) return;
    if (!window.confirm('Đặt lại toàn bộ tiến độ đã thuộc và phiên học của bộ thẻ này?')) return;
    clearPendingTimer();
    const emptyMastered = new Set();
    const firstRound = buildNextRound(studyCards, emptyMastered, [], roundSize);
    setMasteredIds(emptyMastered);
    setRetryIndices([]);
    setRoundRetryIndices([]);
    setRoundNumber(1);
    setShowRoundSummary(false);
    setResults(new Map());
    setSelections(new Map());
    setRound(firstRound);
    setIndex(0);
    setOtherIndex(0);
    setStarredOnly(false);
  };

  const handleRestartAll = () => {
    clearPendingTimer();
    const emptyMastered = new Set();
    const firstRound = buildNextRound(studyCards, emptyMastered, [], roundSize);
    setMasteredIds(emptyMastered);
    setRetryIndices([]);
    setRoundRetryIndices([]);
    setRoundNumber(1);
    setShowRoundSummary(false);
    setResults(new Map());
    setSelections(new Map());
    setRound(firstRound);
    setIndex(0);
    setStarredOnly(false);
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const handleStartFlashMode = () => {
    clearPendingTimer();
    setStarredOnly(false);
    setShowRoundSummary(false);
    setMode('flash');
    setFlipped(false);
    setActiveView('study');
  };

  const handleStartLearnMode = () => {
    clearPendingTimer();
    if (starredOnly) {
      setStarredOnly(false);
      const nextRound = buildNextRound(studyCards, masteredIds, retryIndices, roundSize);
      setRound(nextRound.length > 0 ? nextRound : allQuestions.slice(0, roundSize));
      setResults(new Map());
      setSelections(new Map());
      setIndex(0);
      setRoundNumber(1);
    }
    setShowRoundSummary(false);
    setMode('learn');
    setActiveView('study');
  };

  const handleStartStarredLearn = () => {
    const starredPool = allQuestions.filter((qIdx) => starredIds.has(studyCards[qIdx]?.id));
    if (starredPool.length === 0) return;
    clearPendingTimer();
    setStarredOnly(true);
    setRound(starredPool.slice(0, roundSize));
    setRetryIndices([]);
    setRoundRetryIndices([]);
    setRoundNumber(1);
    setShowRoundSummary(false);
    setResults(new Map());
    setSelections(new Map());
    setIndex(0);
    setMode('learn');
    setActiveView('study');
  };

  const handleRoundSizeChange = (newSize) => {
    clearPendingTimer();
    setRoundSize(newSize);
    const nextRound = starredOnly
      ? allQuestions.filter((qIdx) => starredIds.has(studyCards[qIdx]?.id)).slice(0, newSize)
      : buildNextRound(studyCards, masteredIds, retryIndices, newSize);
    setRound(nextRound.length > 0 ? nextRound : allQuestions.slice(0, newSize));
    setResults(new Map());
    setSelections(new Map());
    setIndex(0);
    setShowRoundSummary(false);
  };

  const handleNextRound = () => {
    clearPendingTimer();
    const missedFromCurrent = getMissedFromResults(round, results);
    const nextQueue = [...new Set([...retryIndices, ...missedFromCurrent])];

    let nextRound = [];
    if (starredOnly) {
      const starredPool = allQuestions.filter((qIdx) => starredIds.has(studyCards[qIdx]?.id));
      nextRound = nextQueue.filter((qIdx) => starredPool.includes(qIdx)).slice(0, roundSize);
    } else {
      nextRound = buildNextRound(studyCards, masteredIds, nextQueue, roundSize);
    }

    if (nextRound.length === 0) return;
    const retryInNextRound = nextRound.filter((qIdx) => nextQueue.includes(qIdx));
    setRetryIndices(nextQueue);
    setRoundRetryIndices(retryInNextRound);
    setRound(nextRound);
    setRoundNumber((n) => n + 1);
    setResults(new Map());
    setSelections(new Map());
    setIndex(0);
    setShowRoundSummary(false);
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const handleFlip = useCallback(() => {
    if (mode !== 'flash') return;
    setFlipped((prev) => !prev);
  }, [mode]);

  const handleSelectOption = (optionIndex, checked, multi) => {
    if (!item) return;
    const nextSelected = new Set(multi ? selections.get(question) ?? [] : []);
    if (checked) nextSelected.add(optionIndex);
    else nextSelected.delete(optionIndex);

    const nextSelections = new Map(selections);
    nextSelections.set(question, nextSelected);
    setSelections(nextSelections);

    if (nextSelected.size !== item.a.length) return;

    const correct = exactMatch(nextSelected, item.a);
    const nextResults = new Map(results);
    nextResults.set(question, correct);
    setResults(nextResults);

    if (correct) {
      setMasteredIds((prev) => {
        if (prev.has(item.id)) return prev;
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      setRetryIndices((prev) => prev.filter((qIdx) => qIdx !== question));
    } else {
      setMasteredIds((prev) => {
        if (!prev.has(item.id)) return prev;
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      setRetryIndices((prev) => (prev.includes(question) ? prev : [...prev, question]));
    }

    if (nextResults.size === round.length) {
      requestAnimationFrame(() => retryRef.current?.focus({ preventScroll: true }));
      return;
    }

    if (safeIndex < questions.length - 1) {
      requestAnimationFrame(() => nextRef.current?.focus({ preventScroll: true }));
    } else {
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (activeView !== 'study') return;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.matches('select, input, textarea, [contenteditable]')
      ) {
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        go(safeIndex + (event.key === 'ArrowRight' ? 1 : -1));
      } else if (
        mode === 'flash' &&
        (event.key === 'ArrowUp' ||
          event.key === 'ArrowDown' ||
          (event.key === ' ' && !event.target.matches('button, a')))
      ) {
        event.preventDefault();
        if (!event.repeat) handleFlip();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeView, safeIndex, mode, go, handleFlip]);

  let headerTitle = 'Thư viện học phần';
  let headerSubtitle = `${sets.length} bộ thẻ · Lưu tiến độ tự động`;
  if (activeView === 'editor') {
    headerTitle = editingSet ? 'Chỉnh sửa bộ thẻ' : 'Tạo bộ thẻ mới';
    headerSubtitle = 'Nhập từng thẻ hoặc dán nhanh từ Excel / Quizlet';
  } else if ((activeView === 'study' || activeView === 'set-overview') && activeSet) {
    headerTitle = activeSet.title;
    headerSubtitle = `${studyCards.length} thẻ`;
  }

  const done = results.has(question);
  const correct = results.get(question);
  const roundDone = isLearn && round.length > 0 && results.size === round.length;
  const correctCount = [...results.values()].filter(Boolean).length;
  const reveal = isLearn ? done : flipped;
  const selected = selections.get(question) ?? new Set();
  const hasNextRound = useMemo(() => {
    if (!isLearn) return false;
    const missedFromCurrent = getMissedFromResults(round, results);
    const nextQueue = [...new Set([...retryIndices, ...missedFromCurrent])];
    if (starredOnly) {
      return nextQueue.length > 0;
    }
    return buildNextRound(studyCards, masteredIds, nextQueue, roundSize).length > 0;
  }, [isLearn, round, results, retryIndices, starredOnly, studyCards, masteredIds, roundSize]);

  const closeSidebarOnMobile = () => {
    if (window.innerWidth < 900) setSidebarOpen(false);
  };

  const handleOpenCreateSet = () => {
    setEditingSet(null);
    setActiveView('editor');
    closeSidebarOnMobile();
  };

  const handleNavigateHome = (section) => {
    clearPendingTimer();
    saveActiveSetId(null);
    setActiveSetId(null);
    setEditingSet(null);
    setHomeSection(section);
    setActiveView('library');
    closeSidebarOnMobile();
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim() && activeView !== 'library') {
      clearPendingTimer();
      saveActiveSetId(null);
      setActiveSetId(null);
      setEditingSet(null);
      setHomeSection('library');
      setActiveView('library');
    }
  };

  const handleQuickStudy = (targetMode) => {
    const targetId = activeSetId || sets[0]?.id;
    if (!targetId) return;
    clearPendingTimer();
    setActiveSetId(targetId);
    saveActiveSetId(targetId);
    setMode(targetMode);
    setFlipped(false);
    setActiveView('study');
    closeSidebarOnMobile();
  };

  return (
    <div className="app-shell">
      <Header
        activeView={activeView}
        title={headerTitle}
        subtitle={headerSubtitle}
        mode={mode}
        searchQuery={searchQuery}
        authEnabled={isSupabaseConfigured}
        user={user}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onSearchChange={handleSearchChange}
        onBackToLibrary={handleBackToLibrary}
        onBackToOverview={() => {
          clearPendingTimer();
          setActiveView('set-overview');
        }}
        onModeChange={handleModeChange}
        onCreateSet={handleOpenCreateSet}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => supabase?.auth.signOut()}
      />

      <div className="app-body">
        <Sidebar
          isOpen={sidebarOpen}
          activeView={activeView}
          homeSection={homeSection}
          sets={sets}
          activeSetId={activeSetId}
          onCloseMobile={() => setSidebarOpen(false)}
          onNavigateHome={handleNavigateHome}
          onSelectSet={(setId) => {
            handleSelectSet(setId);
            closeSidebarOnMobile();
          }}
          onCreateSet={handleOpenCreateSet}
        />

        <main className="main-content">
          {syncNotice && (
            <p className="sync-banner" role="status">
              {syncNotice}
            </p>
          )}
          {activeView === 'library' && (
            <LibraryView
              homeSection={homeSection}
              searchQuery={searchQuery}
              sets={sets}
              progressSummary={progressSummary}
              onSelectSet={(setId) => {
                handleSelectSet(setId);
                closeSidebarOnMobile();
              }}
              onCreateSet={handleOpenCreateSet}
              onEditSet={(set) => {
                setEditingSet(set);
                setActiveView('editor');
              }}
              onDeleteSet={handleDeleteSet}
              onExportSet={exportSetToJson}
              onImportJsonFile={handleImportJsonFile}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeView === 'set-overview' && activeSet && (
            <SetOverview
              studySet={activeSet}
              studyCards={studyCards}
              masteredCount={masteredIds.size}
              starredIds={starredIds}
              hasSavedProgress={masteredIds.size > 0 || results.size > 0}
              onStartFlash={handleStartFlashMode}
              onStartLearn={handleStartLearnMode}
              onStartStarredLearn={handleStartStarredLearn}
              onEditSet={(set) => {
                setEditingSet(set);
                setActiveView('editor');
              }}
              onExportSet={exportSetToJson}
              onResetProgress={handleResetProgress}
              onToggleStarById={handleToggleStarById}
            />
          )}

          {activeView === 'editor' && (
            <SetEditor
              initialSet={editingSet}
              onSave={handleSaveSet}
              onCancel={() => {
                setEditingSet(null);
                setActiveView('library');
              }}
            />
          )}

          {activeView === 'study' && activeSet && isLearn && showRoundSummary ? (
            <RoundSummary
              roundNumber={roundNumber}
              round={round}
              results={results}
              studyCards={studyCards}
              masteredCount={masteredIds.size}
              totalCards={studyCards.length}
              hasNextRound={hasNextRound}
              onNextRound={handleNextRound}
              onRestartAll={handleRestartAll}
              onBackToOverview={() => {
                clearPendingTimer();
                setShowRoundSummary(false);
                setActiveView('set-overview');
              }}
            />
          ) : activeView === 'study' && activeSet && item && (
            <div id="session">
              <ProgressBar
                questions={questions}
                totalBank={studyCards.length}
                index={safeIndex}
                isLearn={isLearn}
                roundNumber={roundNumber}
                roundSize={roundSize}
                resultsSize={results.size}
                correctCount={correctCount}
                masteredCount={masteredIds.size}
                starredCount={starredIds.size}
                onJump={(pos) => go(pos)}
                onRoundSizeChange={handleRoundSizeChange}
              />
              <QuestionCard
                item={item}
                isLearn={isLearn}
                done={done}
                correct={correct}
                reveal={reveal}
                selected={selected}
                answerOrder={isLearn ? answerOrders[question] : null}
                roundDone={roundDone}
                roundNumber={roundNumber}
                isRetry={isLearn && roundRetryIndices.includes(question)}
                isStarred={starredIds.has(item.id)}
                questionRef={questionRef}
                retryRef={retryRef}
                onSelectOption={handleSelectOption}
                onOpenRoundSummary={() => setShowRoundSummary(true)}
                onFlip={handleFlip}
                onToggleStar={handleToggleStar}
              />
              <Controls
                isLearn={isLearn}
                flipped={flipped}
                canPrev={safeIndex > 0}
                canNext={safeIndex < questions.length - 1}
                nextRef={nextRef}
                onPrev={() => go(safeIndex - 1)}
                onFlip={handleFlip}
                onNext={() => go(safeIndex + 1, true)}
              />
            </div>
          )}
        </main>
      </div>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  );
}
