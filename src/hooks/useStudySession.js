import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchRemoteProgress,
  fetchSyncProgress,
  saveRemoteProgress,
  saveSyncProgress,
} from '../services/studySetService';
import {
  DEFAULT_ROUND_SIZE,
  buildNextRound,
  getMissedFromResults,
} from '../utils/learnEngine';
import { buildStudyCards, exactMatch } from '../utils/quiz';
import { loadProgress, saveProgress } from '../utils/storage';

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

export function useStudySession({ activeSet, activeView, user, syncCode, onOpenStudy, onOpenOverview }) {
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
  const [progressVersion, setProgressVersion] = useState(0);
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

  // Persist progress & session to localStorage + Supabase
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

    if (!user?.id && !syncCode) return;
    const syncTimer = setTimeout(() => {
      if (user?.id) {
        saveRemoteProgress(user.id, activeSet.id, progressPayload);
      } else if (syncCode) {
        saveSyncProgress(syncCode, activeSet.id, progressPayload);
      }
    }, 600);
    return () => clearTimeout(syncTimer);
  }, [
    activeSet,
    user,
    syncCode,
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

  // Load remote progress for activeSet when signed in or using syncCode
  useEffect(() => {
    if (!activeSet || (!user?.id && !syncCode)) return;
    let cancelled = false;
    const loader = user?.id
      ? fetchRemoteProgress(user.id, activeSet.id)
      : fetchSyncProgress(syncCode, activeSet.id);

    loader.then((remote) => {
      if (cancelled || !remote) return;
      saveProgress(activeSet.id, remote);
      setMasteredIds(new Set(remote.masteredIds));
      setStarredIds(new Set(remote.starredIds));

      const s = remote.session;
      const total = studyCards.length;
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
      }
      setProgressVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [activeSet, user, syncCode, studyCards]);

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

  const resetProgress = (confirmFirst = true) => {
    if (!activeSet) return;
    if (confirmFirst && !window.confirm('Đặt lại toàn bộ tiến độ đã thuộc và phiên học của bộ thẻ này?')) {
      return;
    }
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
    if (!confirmFirst) {
      requestAnimationFrame(() => questionRef.current?.focus());
    }
  };

  const startFlashMode = () => {
    clearPendingTimer();
    setStarredOnly(false);
    setShowRoundSummary(false);
    setMode('flash');
    setFlipped(false);
    onOpenStudy();
  };

  const startLearnMode = () => {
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
    onOpenStudy();
  };

  const startStarredLearn = () => {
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
    onOpenStudy();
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

  const finalizeAnswer = (questionIdx, cardItem, isCorrect, nextResults) => {
    if (isCorrect) {
      setMasteredIds((prev) => {
        if (prev.has(cardItem.id)) return prev;
        const next = new Set(prev);
        next.add(cardItem.id);
        return next;
      });
      setRetryIndices((prev) => prev.filter((qIdx) => qIdx !== questionIdx));
    } else {
      setMasteredIds((prev) => {
        if (!prev.has(cardItem.id)) return prev;
        const next = new Set(prev);
        next.delete(cardItem.id);
        return next;
      });
      setRetryIndices((prev) => (prev.includes(questionIdx) ? prev : [...prev, questionIdx]));
    }

    if (nextResults.size === round.length) {
      clearPendingTimer();
      nextTimerRef.current = setTimeout(() => {
        setShowRoundSummary(true);
      }, 700);
      requestAnimationFrame(() => retryRef.current?.focus({ preventScroll: true }));
      return;
    }

    if (safeIndex < questions.length - 1) {
      requestAnimationFrame(() => nextRef.current?.focus({ preventScroll: true }));
    } else {
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
    }
  };

  const handleDontKnow = () => {
    if (!item || results.has(question)) return;
    const nextSelections = new Map(selections);
    nextSelections.delete(question);
    setSelections(nextSelections);

    const nextResults = new Map(results);
    nextResults.set(question, false);
    setResults(nextResults);

    finalizeAnswer(question, item, false, nextResults);
  };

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

    finalizeAnswer(question, item, correct, nextResults);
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

  return {
    studyCards,
    mode,
    isLearn,
    questions,
    safeIndex,
    question,
    item,
    round,
    roundSize,
    roundNumber,
    roundRetryIndices,
    showRoundSummary,
    setShowRoundSummary,
    answerOrders,
    results,
    done,
    correct,
    roundDone,
    correctCount,
    reveal,
    selected,
    flipped,
    masteredIds,
    starredIds,
    progressVersion,
    hasNextRound,
    questionRef,
    retryRef,
    nextRef,
    clearPendingTimer,
    go,
    handleModeChange,
    handleToggleStar,
    handleToggleStarById,
    resetProgress,
    startFlashMode,
    startLearnMode,
    startStarredLearn,
    handleRoundSizeChange,
    handleNextRound,
    handleFlip,
    handleDontKnow,
    handleSelectOption,
    backToOverview: () => {
      clearPendingTimer();
      setShowRoundSummary(false);
      onOpenOverview();
    },
  };
}
