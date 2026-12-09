import { CheckCircleIcon, ChevronRightIcon, RotateIcon, StarIcon } from './Icons';

export default function RoundSummary({
  roundNumber,
  round,
  results,
  studyCards,
  masteredCount,
  totalCards,
  hasNextRound,
  onNextRound,
  onRestartAll,
  onBackToOverview,
}) {
  const totalInRound = round.length;
  const correctInRound = [...results.values()].filter(Boolean).length;
  const accuracy = totalInRound > 0 ? Math.round((correctInRound / totalInRound) * 100) : 0;
  const missedCards = round
    .filter((qIdx) => results.get(qIdx) === false)
    .map((qIdx) => studyCards[qIdx])
    .filter(Boolean);

  const overallPercent = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0;
  const allMastered = !hasNextRound && missedCards.length === 0;

  return (
    <section className="card round-summary card-enter" aria-labelledby="round-summary-title">
      <div className="round-summary-head">
        <div>
          <span className={`badge${allMastered ? ' answer' : ''}`}>
            {allMastered ? 'Hoàn thành bộ thẻ' : `Hoàn thành Vòng ${roundNumber}`}
          </span>
          <h2 id="round-summary-title" className="round-summary-title">
            {allMastered
              ? 'Xuất sắc! Bạn đã thuộc toàn bộ bộ thẻ này.'
              : `Bạn đã đúng ${correctInRound} / ${totalInRound} câu (${accuracy}%)`}
          </h2>
          <p className="round-summary-sub">
            Tiến độ chung: <strong>{masteredCount} / {totalCards}</strong> câu đã thuộc ({overallPercent}%)
          </p>
        </div>

        <div className="round-score-circle" aria-hidden="true">
          <span className="round-score-num">{accuracy}%</span>
          <span className="round-score-label">Vòng {roundNumber}</span>
        </div>
      </div>

      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${overallPercent}%` }} />
      </div>

      {missedCards.length > 0 ? (
        <div className="round-missed-box">
          <h3 className="round-missed-title">
            {missedCards.length} câu sẽ được lặp lại ở Vòng {roundNumber + 1}
          </h3>
          <ul className="round-missed-list">
            {missedCards.map((card) => {
              const correctAnswers = card.a.map((idx) => card.o[idx]).filter(Boolean).join(', ');
              return (
                <li key={card.id} className="round-missed-item">
                  <span className="round-missed-q">{card.q}</span>
                  <span className="round-missed-a">
                    <CheckCircleIcon size={15} />
                    {correctAnswers}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="feedback">
          <CheckCircleIcon size={18} />
          Bạn đã trả lời đúng tất cả câu hỏi trong vòng này!
        </p>
      )}

      <div className="round-summary-actions">
        <button type="button" className="btn" onClick={onBackToOverview}>
          Về trang học phần
        </button>

        {hasNextRound ? (
          <button type="button" className="btn btn-primary" onClick={onNextRound}>
            Tiếp tục Vòng {roundNumber + 1}
            <ChevronRightIcon size={18} />
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onRestartAll}>
            <RotateIcon size={16} />
            Học lại từ đầu
          </button>
        )}
      </div>
    </section>
  );
}
