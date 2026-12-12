import Controls from '../components/Controls';
import ProgressBar from '../components/ProgressBar';
import QuestionCard from '../components/QuestionCard';
import RoundSummary from '../components/RoundSummary';

export default function StudyPage({ session, totalCards }) {
  if (session.isLearn && session.showRoundSummary) {
    return (
      <RoundSummary
        roundNumber={session.roundNumber}
        round={session.round}
        results={session.results}
        studyCards={session.studyCards}
        starredIds={session.starredIds}
        masteredCount={session.masteredIds.size}
        totalCards={totalCards}
        hasNextRound={session.hasNextRound}
        onToggleStarById={session.handleToggleStarById}
        onNextRound={session.handleNextRound}
        onRestartAll={() => session.resetProgress(false)}
        onBackToOverview={session.backToOverview}
      />
    );
  }

  if (!session.item) return null;

  return (
    <div id="session">
      <ProgressBar
        questions={session.questions}
        totalBank={totalCards}
        index={session.safeIndex}
        isLearn={session.isLearn}
        roundNumber={session.roundNumber}
        roundSize={session.roundSize}
        resultsSize={session.results.size}
        correctCount={session.correctCount}
        masteredCount={session.masteredIds.size}
        starredCount={session.starredIds.size}
        onJump={(pos) => session.go(pos)}
        onRoundSizeChange={session.handleRoundSizeChange}
      />
      <QuestionCard
        item={session.item}
        isLearn={session.isLearn}
        done={session.done}
        correct={session.correct}
        reveal={session.reveal}
        selected={session.selected}
        answerOrder={session.isLearn ? session.answerOrders[session.question] : null}
        roundDone={session.roundDone}
        roundNumber={session.roundNumber}
        isRetry={session.isLearn && session.roundRetryIndices.includes(session.question)}
        isStarred={session.starredIds.has(session.item.id)}
        questionRef={session.questionRef}
        retryRef={session.retryRef}
        onSelectOption={session.handleSelectOption}
        onOpenRoundSummary={() => session.setShowRoundSummary(true)}
        onFlip={session.handleFlip}
        onToggleStar={session.handleToggleStar}
      />
      <Controls
        isLearn={session.isLearn}
        done={session.done}
        flipped={session.flipped}
        canPrev={session.safeIndex > 0}
        canNext={session.safeIndex < session.questions.length - 1}
        nextRef={session.nextRef}
        onPrev={() => session.go(session.safeIndex - 1)}
        onFlip={session.handleFlip}
        onDontKnow={session.handleDontKnow}
        onNext={() => session.go(session.safeIndex + 1, true)}
      />
    </div>
  );
}
