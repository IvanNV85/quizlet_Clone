import { ChevronLeftIcon, ChevronRightIcon, RotateIcon } from './Icons';

export default function Controls({
  isLearn,
  done,
  flipped,
  canPrev,
  canNext,
  nextRef,
  onPrev,
  onFlip,
  onDontKnow,
  onNext,
}) {
  return (
    <>
      <div className="controls">
        <button
          type="button"
          id="prev"
          className="btn"
          aria-label="Câu trước"
          disabled={!canPrev}
          onClick={onPrev}
        >
          <ChevronLeftIcon size={18} />
          Trước
        </button>

        {!isLearn && (
          <button type="button" id="flip" className="btn btn-primary" onClick={onFlip}>
            <RotateIcon size={16} />
            {flipped ? 'Xem câu hỏi' : 'Lật thẻ'}
          </button>
        )}

        {isLearn && !done && (
          <button type="button" id="dont-know" className="btn" onClick={onDontKnow}>
            Tôi không biết
          </button>
        )}

        <button
          type="button"
          id="next"
          className="btn"
          aria-label="Câu tiếp theo"
          disabled={!canNext}
          ref={nextRef}
          onClick={onNext}
        >
          Câu tiếp theo
          <ChevronRightIcon size={18} />
        </button>
      </div>
      {!isLearn && (
        <p className="hint">
          <kbd>←</kbd> <kbd>→</kbd> chuyển câu · <kbd>Space</kbd> / <kbd>↑</kbd> <kbd>↓</kbd> lật thẻ ở chế độ thẻ ghi nhớ
        </p>
      )}
    </>
  );
}
