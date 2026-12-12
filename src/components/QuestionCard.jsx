import {
  CheckCircleIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  RotateIcon,
  StarIcon,
  XCircleIcon,
} from './Icons';

function NoteAndSource({ item }) {
  const hasExplanation = Boolean(item.explanation && item.explanation.trim());
  const hasNote = Boolean(item.note && item.note.trim());
  const hasLink = Boolean(item.link && item.link.trim());
  const hasSource = Array.isArray(item.source) && item.source.length > 0;

  if (!hasExplanation && !hasNote && !hasLink && !hasSource) return null;

  return (
    <>
      {hasExplanation && (
        <p className="note-box" id="explanation">
          {item.explanation}
        </p>
      )}

      {(hasNote || hasLink) && (
        <p className="note-box" id="note">
          {item.note}
          {hasLink && (
            <>
              {hasNote ? ' ' : ''}
              <a href={item.link} target="_blank" rel="noopener noreferrer">
                Tài liệu đối chiếu
                <ExternalLinkIcon size={13} />
              </a>
            </>
          )}
        </p>
      )}

      {hasSource && (
        <p id="source" className="source">
          {'Nguồn câu hỏi · ' + item.source.join(' · ')}
        </p>
      )}
    </>
  );
}

function StarButton({ isStarred, onToggleStar }) {
  return (
    <button
      type="button"
      className={`star-btn${isStarred ? ' is-starred' : ''}`}
      aria-pressed={isStarred}
      aria-label={isStarred ? 'Bỏ đánh dấu sao' : 'Đánh dấu sao câu này'}
      title={isStarred ? 'Bỏ đánh dấu sao' : 'Đánh dấu sao câu này'}
      onClick={(e) => {
        e.stopPropagation();
        onToggleStar();
      }}
    >
      <StarIcon size={17} filled={isStarred} />
      <span>{isStarred ? 'Đã gắn sao' : 'Gắn sao'}</span>
    </button>
  );
}

export default function QuestionCard({
  item,
  isLearn,
  done,
  correct,
  reveal,
  selected,
  answerOrder,
  roundDone,
  roundNumber,
  isRetry,
  isStarred,
  questionRef,
  retryRef,
  onSelectOption,
  onOpenRoundSummary,
  onFlip,
  onToggleStar,
}) {
  const multi = item.a.length > 1;
  const order = answerOrder || item.o.map((_, i) => i);

  if (!isLearn) {
    return (
      <div className="flashcard-scene">
        <div
          className={`flashcard-inner${reveal ? ' is-flipped' : ''}`}
          onClick={(e) => {
            if (e.target.closest('a, button')) return;
            onFlip();
          }}
        >
          {/* Front Face */}
          <section
            className="card flashcard-face flashcard-front"
            id="card"
            aria-labelledby="question"
          >
            <div>
              <div className="card-header">
                <span className="badge" id="tag">
                  Câu hỏi · {item.o.length > 1 ? `Chọn ${item.a.length} đáp án` : 'Thẻ ghi nhớ'}
                </span>
                <StarButton isStarred={isStarred} onToggleStar={onToggleStar} />
              </div>
              <h2 className="question-title" id="question" lang="en" tabIndex={-1} ref={questionRef}>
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
              {item.o.length > 1 && (
                <ul className="options" id="options" lang="en">
                  {order.map((optionIndex, position) => (
                    <li key={optionIndex} className="option">
                      <span className="letter">{String.fromCharCode(65 + position)}</span>
                      <span className="option-text">{item.o[optionIndex]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="flashcard-hint">Nhấn vào thẻ, phím Space hoặc ↑ ↓ để xem đáp án</p>
          </section>

          {/* Back Face */}
          <section
            className="card flashcard-face flashcard-back"
            aria-label="Đáp án thẻ ghi nhớ"
          >
            <div>
              <div className="card-header">
                <span className="badge answer">Đáp án đúng</span>
                <StarButton isStarred={isStarred} onToggleStar={onToggleStar} />
              </div>
              <h2 className="question-title" lang="en">
                {item.q}
              </h2>
              <ul className="options" lang="en">
                {order.map((optionIndex, position) => {
                  if (!item.a.includes(optionIndex)) return null;
                  return (
                    <li key={optionIndex} className="option correct">
                      <span className="letter">{String.fromCharCode(65 + position)}</span>
                      <span className="option-text">
                        {item.o[optionIndex]}
                        <span className="option-status correct" aria-label="Đáp án đúng">
                          <CheckCircleIcon size={17} />
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <NoteAndSource item={item} />
            </div>
            <p className="flashcard-hint">Nhấn vào thẻ, phím Space hoặc ↑ ↓ để quay lại câu hỏi</p>
          </section>
        </div>
      </div>
    );
  }

  let feedbackText = '';
  if (done) {
    if (correct) {
      feedbackText = 'Chính xác!';
    } else if (selected.size === 0) {
      feedbackText = 'Đã hiện đáp án đúng. Câu này sẽ được ôn lại ở vòng sau.';
    } else {
      feedbackText = 'Chưa đúng. Đáp án đúng được tô xanh.';
    }
  }

  return (
    <section key={item.id} className="card study card-enter" id="card" aria-labelledby="question">
      <div className="card-header">
        <div className="card-header-badges">
          <span className={`badge${done ? ' answer' : ''}`} id="tag">
            {done ? 'Đáp án' : `Chọn ${item.a.length} đáp án`}
          </span>
          {isRetry && (
            <span className="badge retry">
              <RotateIcon size={13} />
              Kiểm tra lại
            </span>
          )}
        </div>
        <StarButton isStarred={isStarred} onToggleStar={onToggleStar} />
      </div>

      <h2 className="question-title" id="question" lang="en" tabIndex={-1} ref={questionRef}>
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
          const answer = item.o[optionIndex];
          const isAnswer = item.a.includes(optionIndex);
          const isSelected = selected.has(optionIndex);
          const interactive = !done;

          let optionClass = 'option';
          if (done && isAnswer) optionClass += ' correct';
          if (done && isSelected && !isAnswer) optionClass += ' incorrect';

          const content = (
            <>
              <span className="letter">{String.fromCharCode(65 + position)}</span>
              <span className="option-text">
                <span>{answer}</span>
                {done && (isAnswer || isSelected) && (
                  <span className="option-tags">
                    {isSelected && (
                      <span className={`option-tag ${isAnswer ? 'is-picked' : 'is-wrong'}`}>
                        {!isAnswer && <XCircleIcon size={14} />}
                        Bạn chọn
                      </span>
                    )}
                    {isAnswer && (
                      <span className="option-tag is-correct">
                        <CheckCircleIcon size={14} />
                        Đáp án đúng
                      </span>
                    )}
                  </span>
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

      {(feedbackText || roundDone) && (
        <div className="actions-row">
          <p id="feedback" role="status" className={`feedback${done && !correct ? ' error' : ''}`}>
            {feedbackText && (done && !correct ? <XCircleIcon size={18} /> : <CheckCircleIcon size={18} />)}
            {feedbackText}
          </p>
          {roundDone && (
            <button
              type="button"
              id="retry"
              className="btn btn-primary"
              ref={retryRef}
              onClick={onOpenRoundSummary}
            >
              Xem tổng kết Vòng {roundNumber}
              <ChevronRightIcon size={17} />
            </button>
          )}
        </div>
      )}

      {done && <NoteAndSource item={item} />}
    </section>
  );
}
