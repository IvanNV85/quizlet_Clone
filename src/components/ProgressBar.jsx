import { StarIcon } from './Icons';

export default function ProgressBar({
  questions,
  totalBank,
  index,
  isLearn,
  review,
  resultsSize,
  correctCount,
  masteredCount,
  starredCount,
  onJump,
}) {
  const current = isLearn ? resultsSize : index + 1;
  const percent = questions.length > 0 ? Math.round((current / questions.length) * 100) : 0;

  return (
    <div className="progress-wrap">
      <div className="progressline">
        <label className="jump-label">
          Câu
          <select
            id="jump"
            className="jump-select"
            aria-label="Đi đến câu"
            value={index}
            onChange={(e) => onJump(Number(e.target.value))}
          >
            {questions.map((question, position) => (
              <option key={question} value={position}>
                {question + 1} / {totalBank}
              </option>
            ))}
          </select>
        </label>

        <div className="stat-pills">
          {isLearn ? (
            <>
              <span className="stat-pill">
                {review ? 'Làm lại' : 'Đã làm'} {resultsSize} / {questions.length}
              </span>
              <span className="stat-pill correct">Đúng {correctCount}</span>
            </>
          ) : (
            <span className="stat-pill">
              Thẻ {index + 1} / {questions.length}
            </span>
          )}
          <span className="stat-pill" title="Tổng số câu đã trả lời đúng ít nhất 1 lần">
            Đã thuộc {masteredCount}/{totalBank}
          </span>
          <span className="stat-pill star" title="Số câu đã đánh dấu sao">
            <StarIcon size={13} filled={starredCount > 0} />
            {starredCount}
          </span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="Tiến độ"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={current}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
