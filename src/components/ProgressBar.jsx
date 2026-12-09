import { ROUND_SIZE_OPTIONS } from '../utils/learnEngine';
import CustomSelect from './CustomSelect';
import { StarIcon } from './Icons';

export default function ProgressBar({
  questions,
  totalBank,
  index,
  isLearn,
  roundNumber,
  roundSize,
  resultsSize,
  correctCount,
  masteredCount,
  starredCount,
  onJump,
  onRoundSizeChange,
}) {
  const current = isLearn ? resultsSize : index + 1;
  const percent = questions.length > 0 ? Math.round((current / questions.length) * 100) : 0;

  const jumpOptions = questions.map((question, position) => ({
    value: position,
    label: isLearn ? `${position + 1} / ${questions.length}` : `${question + 1} / ${totalBank}`,
  }));

  const roundSizeOptions = ROUND_SIZE_OPTIONS.map((size) => ({
    value: size,
    label: `${size} câu`,
  }));

  return (
    <div className="progress-wrap">
      <div className="progressline">
        <div className="progress-left-controls">
          <div className="jump-label">
            <span>Câu</span>
            <CustomSelect
              id="jump"
              ariaLabel="Đi đến câu"
              value={index}
              options={jumpOptions}
              onChange={(val) => onJump(Number(val))}
            />
          </div>

          {isLearn && (
            <div className="jump-label">
              <span>Mỗi vòng</span>
              <CustomSelect
                ariaLabel="Số câu mỗi vòng"
                value={roundSize}
                options={roundSizeOptions}
                onChange={(val) => onRoundSizeChange(Number(val))}
              />
            </div>
          )}
        </div>

        <div className="stat-pills">
          {isLearn ? (
            <>
              <span className="badge">Vòng {roundNumber}</span>
              <span className="stat-pill">
                Đã làm {resultsSize} / {questions.length}
              </span>
              <span className="stat-pill correct">Đúng {correctCount}</span>
            </>
          ) : (
            <span className="stat-pill">
              Thẻ {index + 1} / {questions.length}
            </span>
          )}
          <span className="stat-pill" title="Tổng số câu đã trả lời đúng">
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
