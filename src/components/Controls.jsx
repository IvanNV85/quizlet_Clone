export default function Controls({
  isLearn,
  flipped,
  canPrev,
  canNext,
  nextRef,
  onPrev,
  onFlip,
  onNext,
}) {
  return (
    <>
      <div className="row controls">
        <button type="button" id="prev" aria-label="Câu trước" disabled={!canPrev} onClick={onPrev}>
          ← Trước
        </button>
        {!isLearn && (
          <button type="button" id="flip" onClick={onFlip}>
            {flipped ? '↕ Xem câu hỏi' : '↕ Lật thẻ'}
          </button>
        )}
        <button
          type="button"
          id="next"
          aria-label="Câu tiếp theo"
          disabled={!canNext}
          ref={nextRef}
          onClick={onNext}
        >
          Câu tiếp theo →
        </button>
      </div>
      <p className="hint">
        <kbd>←</kbd> <kbd>→</kbd> chuyển câu · <kbd>↑</kbd> <kbd>↓</kbd> lật thẻ ở chế độ thẻ ghi nhớ
      </p>
    </>
  );
}
