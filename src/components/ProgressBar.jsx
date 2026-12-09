export default function ProgressBar({
  questions,
  totalBank,
  index,
  isLearn,
  review,
  resultsSize,
  correctCount,
  onJump,
}) {
  const countText = isLearn
    ? `${review ? 'Làm lại' : 'Đã làm'} ${resultsSize} / ${questions.length} · Đúng ${correctCount}`
    : `${totalBank} thẻ`;

  return (
    <>
      <div className="progressline">
        <label>
          Câu{' '}
          <select
            id="jump"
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
        <span id="count">{countText}</span>
      </div>
      <progress
        id="progress"
        aria-label="Tiến độ"
        max={questions.length}
        value={isLearn ? resultsSize : index + 1}
      />
    </>
  );
}
