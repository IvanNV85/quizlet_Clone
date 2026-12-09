export default function SetupCard({
  shuffleQuestions,
  shuffleAnswers,
  onShuffleQuestionsChange,
  onShuffleAnswersChange,
  onStart,
}) {
  return (
    <section className="card" id="setup" aria-labelledby="setup-title">
      <h2 id="setup-title">Tùy chọn trước khi học</h2>
      <label className="option">
        <input
          type="checkbox"
          id="shuffleQuestions"
          checked={shuffleQuestions}
          onChange={(e) => onShuffleQuestionsChange(e.target.checked)}
        />
        {' '}Trộn thứ tự câu hỏi
      </label>
      <label className="option">
        <input
          type="checkbox"
          id="shuffleAnswers"
          checked={shuffleAnswers}
          onChange={(e) => onShuffleAnswersChange(e.target.checked)}
        />
        {' '}Trộn vị trí đáp án trong từng câu
      </label>
      <div className="actions">
        <button type="button" id="start" className="primary" onClick={onStart}>
          Bắt đầu học
        </button>
      </div>
    </section>
  );
}
