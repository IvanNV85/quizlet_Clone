import { useCallback, useEffect, useRef, useState } from 'react';
import bank from './data/bank.json';
import { exactMatch, shuffled } from './utils/quiz';
import Header from './components/Header';
import SetupCard from './components/SetupCard';
import ProgressBar from './components/ProgressBar';
import QuestionCard from './components/QuestionCard';
import Controls from './components/Controls';

const allQuestions = bank.map((_, i) => i);

export default function App() {
  const [mode, setMode] = useState('learn');
  const [started, setStarted] = useState(false);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleAnswers, setShuffleAnswers] = useState(false);

  const [round, setRound] = useState(allQuestions);
  const [answerOrders, setAnswerOrders] = useState([]);
  const [results, setResults] = useState(() => new Map());
  const [selections, setSelections] = useState(() => new Map());
  const [index, setIndex] = useState(0);
  const [otherIndex, setOtherIndex] = useState(0);
  const [review, setReview] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const nextTimerRef = useRef(null);
  const questionRef = useRef(null);
  const retryRef = useRef(null);
  const nextRef = useRef(null);

  const isLearn = mode === 'learn';
  const configuring = isLearn && !started;
  const questions = isLearn ? round : allQuestions;
  const question = questions[index];
  const item = bank[question];

  const clearPendingTimer = useCallback(() => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  const go = useCallback(
    (to, focusQuestion = false) => {
      if (to < 0 || to >= questions.length || to === index) return;
      clearPendingTimer();
      setIndex(to);
      setFlipped(false);
      if (focusQuestion) {
        requestAnimationFrame(() => questionRef.current?.focus());
      }
    },
    [questions.length, index, clearPendingTimer]
  );

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    clearPendingTimer();
    setMode(nextMode);
    setIndex(otherIndex);
    setOtherIndex(index);
    setFlipped(false);
  };

  const handleStart = () => {
    clearPendingTimer();
    setRound(shuffleQuestions ? shuffled(allQuestions) : allQuestions);
    setAnswerOrders(
      shuffleAnswers ? bank.map((q) => shuffled(q.o.map((_, i) => i))) : []
    );
    setResults(new Map());
    setSelections(new Map());
    setReview(false);
    setIndex(0);
    setStarted(true);
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const handleOpenSetup = () => {
    clearPendingTimer();
    setStarted(false);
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
        (q, pos) => pos > index && !nextResults.has(q)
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
    } else if (index < questions.length - 1) {
      requestAnimationFrame(() => nextRef.current?.focus({ preventScroll: true }));
    } else {
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (configuring) return;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.matches('select, textarea, [contenteditable]')
      ) {
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        go(index + (event.key === 'ArrowRight' ? 1 : -1));
      } else if (mode === 'flash' && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        if (!event.repeat) handleFlip();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [configuring, index, mode, go, handleFlip]);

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
        mode={mode}
        totalQuestions={bank.length}
        showSetupButton={isLearn && started}
        onModeChange={handleModeChange}
        onOpenSetup={handleOpenSetup}
      />

      {configuring ? (
        <SetupCard
          shuffleQuestions={shuffleQuestions}
          shuffleAnswers={shuffleAnswers}
          onShuffleQuestionsChange={setShuffleQuestions}
          onShuffleAnswersChange={setShuffleAnswers}
          onStart={handleStart}
        />
      ) : (
        <div id="session">
          <ProgressBar
            questions={questions}
            totalBank={bank.length}
            index={index}
            isLearn={isLearn}
            review={review}
            resultsSize={results.size}
            correctCount={correctCount}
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
            questionRef={questionRef}
            retryRef={retryRef}
            onSelectOption={handleSelectOption}
            onRetryMissed={handleRetryMissed}
            onFlip={handleFlip}
          />
          <Controls
            isLearn={isLearn}
            flipped={flipped}
            canPrev={index > 0}
            canNext={index < questions.length - 1}
            nextRef={nextRef}
            onPrev={() => go(index - 1)}
            onFlip={handleFlip}
            onNext={() => go(index + 1, true)}
          />
        </div>
      )}
    </main>
  );
}
