import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exactMatch, shuffled } from './utils/quiz';
import {
  deleteProgress,
  loadActiveSetId,
  loadAllProgressSummary,
  loadProgress,
  loadSets,
  saveActiveSetId,
  saveCustomSets,
  saveProgress,
} from './utils/storage';
import { exportSetToJson, parseImportedJson } from './utils/importExport';
import Header from './components/Header';
import LibraryView from './components/LibraryView';
import SetEditor from './components/SetEditor';
import SetupCard from './components/SetupCard';
import ProgressBar from './components/ProgressBar';
import QuestionCard from './components/QuestionCard';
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
    return savedId && initialSets.some((s) => s.id === savedId) ? 'study' : 'library';
  });
  const [editingSet, setEditingSet] = useState(null);
  const [progressVersion, setProgressVersion] = useState(0);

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
  const [started, setStarted] = useState(false);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleAnswers, setShuffleAnswers] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);

  const [round, setRound] = useState([]);
  const [answerOrders, setAnswerOrders] = useState([]);
  const [results, setResults] = useState(() => new Map());
  const [selections, setSelections] = useState(() => new Map());
  const [index, setIndex] = useState(0);
  const [otherIndex, setOtherIndex] = useState(0);
  const [review, setReview] = useState(false);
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
    if (s && Array.isArray(s.round) && s.round.length > 0 && s.round.every((q) => q >= 0 && q < total)) {
      setMode(s.mode === 'flash' ? 'flash' : 'learn');
      setStarted(Boolean(s.started));
      setShuffleQuestions(Boolean(s.shuffleQuestions));
      setShuffleAnswers(Boolean(s.shuffleAnswers));
      setStarredOnly(Boolean(s.starredOnly));
      setRound(s.round);
      setAnswerOrders(Array.isArray(s.answerOrders) ? s.answerOrders : []);
      setResults(new Map(Array.isArray(s.results) ? s.results : []));
      setSelections(deserializeMapOfSets(s.selections, total));
      setIndex(Math.min(Math.max(0, s.index || 0), s.round.length - 1));
      setOtherIndex(Math.min(Math.max(0, s.otherIndex || 0), Math.max(0, total - 1)));
      setReview(Boolean(s.review));
      setFlipped(false);
    } else {
      const defaultOrder = studyCards.map((_, i) => i);
      setMode('learn');
      setStarted(false);
      setShuffleQuestions(false);
      setShuffleAnswers(false);
      setStarredOnly(false);
      setRound(defaultOrder);
      setAnswerOrders([]);
      setResults(new Map());
      setSelections(new Map());
      setIndex(0);
      setOtherIndex(0);
      setReview(false);
      setFlipped(false);
    }

    hydratedSetRef.current = activeSet.id;
  }, [activeSet, studyCards]);

  // Persist progress & session to localStorage
  useEffect(() => {
    if (!activeSet || hydratedSetRef.current !== activeSet.id) return;

    saveProgress(activeSet.id, {
      masteredIds: [...masteredIds],
      starredIds: [...starredIds],
      session: {
        mode,
        started,
        shuffleQuestions,
        shuffleAnswers,
        starredOnly,
        round,
        answerOrders,
        results: [...results.entries()],
        selections: serializeMapOfSets(selections),
        index,
        otherIndex,
        review,
      },
    });
    setProgressVersion((v) => v + 1);
  }, [
    activeSet,
    masteredIds,
    starredIds,
    mode,
    started,
    shuffleQuestions,
    shuffleAnswers,
    starredOnly,
    round,
    answerOrders,
    results,
    selections,
    index,
    otherIndex,
    review,
  ]);

  const progressSummary = useMemo(
    () => loadAllProgressSummary(sets),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sets, progressVersion]
  );

  const isLearn = mode === 'learn';
  const configuring = isLearn && !started;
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
    setActiveView('study');
  };

  const handleBackToLibrary = () => {
    clearPendingTimer();
    saveActiveSetId(null);
    setActiveSetId(null);
    setEditingSet(null);
    setActiveView('library');
  };

  const handleSaveSet = (savedSet) => {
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
  };

  const handleDeleteSet = (setId) => {
    deleteProgress(setId);
    setSets((prev) => {
      const next = prev.filter((s) => s.id !== setId);
      saveCustomSets(next);
      return next;
    });
    if (activeSetId === setId) {
      handleBackToLibrary();
    }
  };

  const handleImportJsonFile = (jsonText, fallbackTitle) => {
    const importedSet = parseImportedJson(jsonText, fallbackTitle);
    setSets((prev) => {
      const next = [...prev, importedSet];
      saveCustomSets(next);
      return next;
    });
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    clearPendingTimer();
    setMode(nextMode);
    setIndex(otherIndex);
    setOtherIndex(safeIndex);
    setFlipped(false);
  };

  const handleStart = () => {
    clearPendingTimer();
    let pool = allQuestions;
    if (starredOnly && starredIds.size > 0) {
      const starredPool = allQuestions.filter((qIdx) => starredIds.has(studyCards[qIdx]?.id));
      if (starredPool.length > 0) pool = starredPool;
    }

    setRound(shuffleQuestions ? shuffled(pool) : pool);
    setAnswerOrders(
      shuffleAnswers ? studyCards.map((q) => shuffled(q.o.map((_, i) => i))) : []
    );
    setResults(new Map());
    setSelections(new Map());
    setReview(false);
    setIndex(0);
    setStarted(true);
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const handleResetProgress = () => {
    if (!activeSet) return;
    if (!window.confirm('Đặt lại toàn bộ tiến độ đã thuộc và phiên học của bộ thẻ này?')) return;
    clearPendingTimer();
    setMasteredIds(new Set());
    setResults(new Map());
    setSelections(new Map());
    setRound(allQuestions);
    setIndex(0);
    setOtherIndex(0);
    setReview(false);
    setStarted(false);
  };

  const handleToggleStar = () => {
    if (!item) return;
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const handleRetryMissed = useCallback(() => {
    if (mode !== 'learn' || results.size !== round.length) return;
    const missed = round.filter((q) => results.get(q) === false);
    if (!missed.length) return;

    clearPendingTimer();
    setRound(missed);
    setResults(new Map());
    setSelections(new Map());
    setReview(true);
    setIndex(0);
    requestAnimationFrame(() => questionRef.current?.focus());
  }, [mode, results, round, clearPendingTimer]);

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
    }

    if (nextResults.size === round.length) {
      const hasMissed = [...nextResults.values()].some((v) => !v);
      if (correct && hasMissed) {
        nextTimerRef.current = setTimeout(() => {
          clearPendingTimer();
          const missed = round.filter((q) => nextResults.get(q) === false);
          if (!missed.length) return;
          setRound(missed);
          setResults(new Map());
          setSelections(new Map());
          setReview(true);
          setIndex(0);
          requestAnimationFrame(() => questionRef.current?.focus());
        }, 550);
      } else if (hasMissed) {
        requestAnimationFrame(() => retryRef.current?.focus({ preventScroll: true }));
      } else {
        requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
      }
      return;
    }

    if (correct) {
      const remaining = round.findIndex(
        (q, pos) => pos > safeIndex && !nextResults.has(q)
      );
      const nextPos =
        remaining === -1
          ? round.findIndex((q) => !nextResults.has(q))
          : remaining;
      nextTimerRef.current = setTimeout(() => {
        setIndex(nextPos);
        setFlipped(false);
        requestAnimationFrame(() => questionRef.current?.focus());
      }, 550);
    } else if (safeIndex < questions.length - 1) {
      requestAnimationFrame(() => nextRef.current?.focus({ preventScroll: true }));
    } else {
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (activeView !== 'study' || configuring) return;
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
      } else if (mode === 'flash' && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        if (!event.repeat) handleFlip();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeView, configuring, safeIndex, mode, go, handleFlip]);

  let headerTitle = 'Thư viện học phần';
  let headerSubtitle = `${sets.length} bộ thẻ · Lưu tiến độ tự động`;
  if (activeView === 'editor') {
    headerTitle = editingSet ? 'Chỉnh sửa bộ thẻ' : 'Tạo bộ thẻ mới';
    headerSubtitle = 'Nhập từng thẻ hoặc dán nhanh từ Excel / Quizlet';
  } else if (activeView === 'study' && activeSet) {
    headerTitle = activeSet.title;
    headerSubtitle = `${studyCards.length} thẻ`;
  }

  const done = results.has(question);
  const correct = results.get(question);
  const roundDone = isLearn && results.size === round.length;
  const correctCount = [...results.values()].filter(Boolean).length;
  const missedCount = roundDone ? round.length - correctCount : 0;
  const reveal = isLearn ? done : flipped;
  const selected = selections.get(question) ?? new Set();

  return (
    <main>
      <Header
        activeView={activeView}
        title={headerTitle}
        subtitle={headerSubtitle}
        mode={mode}
        showSetupButton={activeView === 'study' && isLearn && started}
        onBackToLibrary={handleBackToLibrary}
        onModeChange={handleModeChange}
        onOpenSetup={() => {
          clearPendingTimer();
          setStarted(false);
        }}
      />

      {activeView === 'library' && (
        <LibraryView
          sets={sets}
          progressSummary={progressSummary}
          onSelectSet={handleSelectSet}
          onCreateSet={() => {
            setEditingSet(null);
            setActiveView('editor');
          }}
          onEditSet={(set) => {
            setEditingSet(set);
            setActiveView('editor');
          }}
          onDeleteSet={handleDeleteSet}
          onExportSet={exportSetToJson}
          onImportJsonFile={handleImportJsonFile}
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

      {activeView === 'study' && activeSet && item && (
        configuring ? (
          <SetupCard
            shuffleQuestions={shuffleQuestions}
            shuffleAnswers={shuffleAnswers}
            starredOnly={starredOnly}
            starredCount={starredIds.size}
            hasSavedProgress={masteredIds.size > 0 || results.size > 0}
            onShuffleQuestionsChange={setShuffleQuestions}
            onShuffleAnswersChange={setShuffleAnswers}
            onStarredOnlyChange={setStarredOnly}
            onStart={handleStart}
            onResetProgress={handleResetProgress}
          />
        ) : (
          <div id="session">
            <ProgressBar
              questions={questions}
              totalBank={studyCards.length}
              index={safeIndex}
              isLearn={isLearn}
              review={review}
              resultsSize={results.size}
              correctCount={correctCount}
              masteredCount={masteredIds.size}
              starredCount={starredIds.size}
              onJump={(pos) => go(pos)}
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
              missedCount={missedCount}
              isStarred={starredIds.has(item.id)}
              questionRef={questionRef}
              retryRef={retryRef}
              onSelectOption={handleSelectOption}
              onRetryMissed={handleRetryMissed}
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
        )
      )}
    </main>
  );
}
