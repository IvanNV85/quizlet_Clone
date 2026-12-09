import { ChevronRightIcon } from './Icons';

export default function SetupCard({
  shuffleQuestions,
  shuffleAnswers,
  onShuffleQuestionsChange,
  onShuffleAnswersChange,
  onStart,
}) {
  return (
    <section className="card setup-card" id="setup" aria-labelledby="setup-title">
      <h2 id="setup-title">Tùy chọn trước khi học</h2>
      <p className="setup-desc">
        Chọn cách sắp xếp câu hỏi và đáp án trước khi bắt đầu phiên ôn tập.
      </p>

      <div className="setup-options">
        <label className="setup-option">
          <input
            type="checkbox"
            id="shuffleQuestions"
            checked={shuffleQuestions}
            onChange={(e) => onShuffleQuestionsChange(e.target.checked)}
          />
          <span>
            <span className="setup-option-title">Trộn thứ tự câu hỏi</span>
            <span className="setup-option-hint">
              Xáo trộn ngẫu nhiên toàn bộ câu hỏi thay vì làm theo thứ tự gốc.
            </span>
          </span>
        </label>

        <label className="setup-option">
          <input
            type="checkbox"
            id="shuffleAnswers"
            checked={shuffleAnswers}
            onChange={(e) => onShuffleAnswersChange(e.target.checked)}
          />
          <span>
            <span className="setup-option-title">Trộn vị trí đáp án trong từng câu</span>
            <span className="setup-option-hint">
              Đảo thứ tự A, B, C, D để tránh học vẹt vị trí đáp án.
            </span>
          </span>
        </label>
      </div>

      <div className="actions-row">
        <button type="button" id="start" className="btn btn-primary" onClick={onStart}>
          Bắt đầu học
          <ChevronRightIcon size={18} />
        </button>
      </div>
    </section>
  );
}
