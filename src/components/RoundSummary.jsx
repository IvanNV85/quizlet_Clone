import { useEffect } from 'react';
import { CheckCircleIcon, ChevronRightIcon, RotateIcon, StarIcon } from './Icons';

export default function RoundSummary({
  roundNumber,
  round,
  results,
  studyCards,
  starredIds,
  masteredCount,
  totalCards,
  hasNextRound,
  onToggleStarById,
  onNextRound,
  onRestartAll,
  onBackToOverview,
}) {
  const totalInRound = round.length;
  const correctInRound = [...results.values()].filter(Boolean).length;
  const overallPercent = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0;
  const allMastered = !hasNextRound && correctInRound === totalInRound;

  const roundItems = round
    .map((qIdx) => ({
      qIdx,
      card: studyCards[qIdx],
      isCorrect: results.get(qIdx) === true,
    }))
    .filter((entry) => entry.card);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.matches('button, a, input, textarea, select')
      ) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (hasNextRound) onNextRound();
        else onRestartAll();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hasNextRound, onNextRound, onRestartAll]);

  const headingText = allMastered
    ? 'Xuất sắc! Bạn đã thuộc toàn bộ bộ thẻ.'
    : correctInRound === totalInRound
      ? 'Làm tốt lắm! Tiếp tục giữ vững nhé.'
      : 'Hãy tiếp tục phát huy.';

  return (
    <section className="round-summary-wrap card-enter" aria-labelledby="round-summary-title">
      <div className="round-summary-top">
        <div className="round-summary-kicker">
          <span className="badge">Vòng {roundNumber}</span>
          <span className="stat-pill correct">
            Đúng {correctInRound}/{totalInRound} câu trong lượt
          </span>
        </div>

        <h2 id="round-summary-title" className="round-summary-heading">
          {headingText}
        </h2>

        <p className="round-overall-label">
          Tiến trình tổng thể: <strong>{overallPercent}%</strong>
        </p>

        <div className="round-overall-bar">
          <span className="round-node is-done" title="Số câu đã thuộc">
            {masteredCount}
          </span>
          <div className="progress-track round-overall-track" aria-hidden="true">
            <div className="progress-fill is-green" style={{ width: `${overallPercent}%` }} />
          </div>
          <span className="round-node" title="Tổng số câu hỏi">
            {totalCards}
          </span>
        </div>

        <div className="round-overall-captions">
          <span className="caption-done">Đúng</span>
          <span>Tổng số câu hỏi</span>
        </div>
      </div>

      <div className="round-terms-section">
        <h3 className="round-terms-title">Thuật ngữ đã học trong lượt này</h3>

        <ul className="round-terms-list">
          {roundItems.map(({ card, isCorrect }) => {
            const correctAnswers = card.a.map((idx) => card.o[idx]).filter(Boolean).join(', ');
            const isStarred = starredIds.has(card.id);

            return (
              <li key={card.id} className="card round-term-row">
                <div className="round-term-q">
                  <p className="round-term-q-text">{card.q}</p>
                  {!isCorrect && (
                    <span className="badge retry">Ôn lại ở vòng sau</span>
                  )}
                </div>

                <div className="round-term-divider" aria-hidden="true" />

                <div className="round-term-a">
                  <span className="round-term-a-text">
                    {isCorrect && <CheckCircleIcon size={15} />}
                    {correctAnswers}
                  </span>
                  <button
                    type="button"
                    className={`icon-btn${isStarred ? ' is-starred-icon' : ''}`}
                    aria-pressed={isStarred}
                    aria-label={isStarred ? 'Bỏ gắn sao' : 'Gắn sao'}
                    title={isStarred ? 'Bỏ gắn sao' : 'Gắn sao'}
                    onClick={() => onToggleStarById(card.id)}
                  >
                    <StarIcon size={15} filled={isStarred} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="round-summary-footer">
        <div className="round-footer-left">
          <button type="button" className="btn btn-ghost" onClick={onBackToOverview}>
            Về trang học phần
          </button>
          <span className="round-key-hint">
            Nhấn <kbd>Enter</kbd> hoặc <kbd>Space</kbd> để tiếp tục
          </span>
        </div>

        {hasNextRound ? (
          <button type="button" className="btn btn-primary" onClick={onNextRound}>
            Tiếp tục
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
