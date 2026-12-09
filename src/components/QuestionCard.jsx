export default function QuestionCard({
  item,
  isLearn,
  done,
  correct,
  reveal,
  selected,
  answerOrder,
  roundDone,
  missedCount,
  questionRef,
  retryRef,
  onSelectOption,
  onRetryMissed,
}) {
  const multi = item.a.length > 1;
  const order = answerOrder || item.o.map((_, i) => i);

  let feedbackText = '';
  if (roundDone && missedCount === 0) {
    feedbackText = 'Hoàn thành! Bạn đã trả lời đúng tất cả các câu.';
  } else if (isLearn && done) {
    feedbackText = correct
      ? 'Chính xác!'
      : 'Chưa đúng. Đáp án đúng được tô xanh.';
  }

  return (
    <section className={`card${isLearn ? ' study' : ''}`} id="card" aria-labelledby="question">
      <div className="tag" id="tag">
        {reveal ? 'Đáp án' : `Chọn ${item.a.length} đáp án`}
      </div>
      <h2 id="question" lang="en" tabIndex={-1} ref={questionRef}>
        {item.q}
      </h2>

      {item.diagram && (
        <img
          id="diagram"
          className="diagram"
          src={item.diagram}
          alt="Sơ đồ hoặc bảng số liệu đi kèm câu hỏi"
        />
      )}

      <ul className="options" id="options" lang="en">
        {order.map((optionIndex, position) => {
          if (!isLearn && reveal && !item.a.includes(optionIndex)) {
            return null;
          }

          const answer = item.o[optionIndex];
          const isAnswer = item.a.includes(optionIndex);
          const isSelected = selected.has(optionIndex);
          const interactive = isLearn && !done;

          let optionClass = 'option';
          if (isLearn && done && isAnswer) optionClass += ' correct';
          if (isLearn && done && isSelected && !isAnswer) optionClass += ' incorrect';

          const content = (
            <>
              <span className="letter">{String.fromCharCode(65 + position)}.</span>
              <span>
                {answer}
                {isLearn && done && (isAnswer || isSelected) && (
                  <strong aria-label={isAnswer ? 'Đáp án đúng' : 'Lựa chọn sai'}>
                    {isAnswer ? ' ✓' : ' ✗'}
                  </strong>
                )}
              </span>
            </>
          );

          if (interactive) {
            return (
              <li key={optionIndex}>
                <label className={optionClass}>
                  <input
                    type={multi ? 'checkbox' : 'radio'}
                    name="choice"
                    checked={isSelected}
                    onChange={(e) => onSelectOption(optionIndex, e.target.checked, multi)}
                  />
                  {content}
                </label>
              </li>
            );
          }

          return (
            <li key={optionIndex} className={optionClass}>
              {content}
            </li>
          );
        })}
      </ul>

      <div className="row actions">
        <p id="feedback" role="status" className={isLearn && done && !correct ? 'error' : ''}>
          {feedbackText}
        </p>
        {missedCount > 0 && (
          <button
            type="button"
            id="retry"
            className="primary"
            ref={retryRef}
            onClick={onRetryMissed}
          >
            Làm lại {missedCount} câu sai
          </button>
        )}
      </div>

      {reveal && !(isLearn && correct) && (
        <>
          <p className="note" id="explanation">
            {item.explanation}
          </p>
          {item.note && (
            <p className="note" id="note">
              {item.note}
              {item.link && (
                <>
                  {' '}
                  <a href={item.link} target="_blank" rel="noopener">
                    Tài liệu đối chiếu
                  </a>
                </>
              )}
            </p>
          )}
          {!item.note && item.link && (
            <p className="note" id="note">
              <a href={item.link} target="_blank" rel="noopener">
                Tài liệu đối chiếu
              </a>
            </p>
          )}
          <p id="source" className="source">
            {'Nguồn câu hỏi · ' + item.source.join(' · ')}
          </p>
        </>
      )}
    </section>
  );
}
