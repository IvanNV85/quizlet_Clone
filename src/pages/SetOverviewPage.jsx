import { useCallback, useEffect, useState } from 'react';
import QuestionCard from '../components/QuestionCard';
import SetTermsList from '../components/SetTermsList';
import {
  BrainIcon,
  CardStackIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  EditIcon,
  RotateIcon,
  StarIcon,
} from '../components/Icons';

export default function SetOverviewPage({
  studySet,
  studyCards,
  masteredIds,
  masteredCount,
  starredIds,
  hasSavedProgress,
  onStartFlash,
  onStartLearn,
  onStartStarredLearn,
  onEditSet,
  onExportSet,
  onResetProgress,
  onToggleStarById,
}) {
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewFlipped, setPreviewFlipped] = useState(false);

  const total = studyCards.length;
  const safeIndex = Math.min(previewIndex, Math.max(0, total - 1));
  const previewItem = studyCards[safeIndex];
  const starredCount = starredIds.size;

  const goPreview = useCallback(
    (nextIdx) => {
      if (nextIdx < 0 || nextIdx >= total) return;
      setPreviewIndex(nextIdx);
      setPreviewFlipped(false);
    },
    [total]
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.target.matches('select, input, textarea, [contenteditable]')
      ) {
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        goPreview(safeIndex + (event.key === 'ArrowRight' ? 1 : -1));
      } else if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        (event.key === ' ' && !event.target.matches('button, a'))
      ) {
        event.preventDefault();
        if (!event.repeat) setPreviewFlipped((prev) => !prev);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, goPreview]);

  return (
    <div className="set-overview">
      {/* Set Header */}
      <div className="set-overview-header">
        <div>
          <div className="set-badges">
            <span className={`badge${studySet.isDefault ? '' : ' answer'}`}>
              {studySet.isDefault ? 'Mặc định' : 'Tự tạo'}
            </span>
            <span className="stat-pill">{total} thuật ngữ</span>
            <span className="stat-pill correct">
              Đã thuộc {masteredCount}/{total}
            </span>
          </div>
          <h2 className="set-overview-title">{studySet.title}</h2>
          {studySet.description && (
            <p className="set-overview-desc">{studySet.description}</p>
          )}
        </div>

        <div className="set-overview-tools">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onExportSet(studySet)}
            title="Xuất bộ thẻ ra file .json"
          >
            <DownloadIcon size={16} />
            Xuất .json
          </button>

          {!studySet.isDefault && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onEditSet(studySet)}
            >
              <EditIcon size={16} />
              Chỉnh sửa
            </button>
          )}

          {hasSavedProgress && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onResetProgress}
              title="Đặt lại toàn bộ tiến độ đã lưu"
            >
              <RotateIcon size={15} />
              Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* Mode Launcher Row (Quizlet structure) */}
      <div className="mode-launcher-grid" role="group" aria-label="Chọn chế độ học">
        <button
          type="button"
          className="mode-launcher-card"
          onClick={onStartFlash}
        >
          <span className="mode-launcher-icon is-pink">
            <CardStackIcon size={20} />
          </span>
          <span>
            <span className="mode-launcher-title">Thẻ ghi nhớ</span>
            <span className="mode-launcher-sub">Lật thẻ 3D ôn tập nhanh</span>
          </span>
        </button>

        <button
          type="button"
          className="mode-launcher-card"
          onClick={onStartLearn}
        >
          <span className="mode-launcher-icon is-green">
            <BrainIcon size={20} />
          </span>
          <span>
            <span className="mode-launcher-title">Chế độ học</span>
            <span className="mode-launcher-sub">Trắc nghiệm &amp; làm lại câu sai</span>
          </span>
        </button>

        <button
          type="button"
          className="mode-launcher-card"
          disabled={starredCount === 0}
          onClick={onStartStarredLearn}
        >
          <span className="mode-launcher-icon is-star">
            <StarIcon size={20} filled={starredCount > 0} />
          </span>
          <span>
            <span className="mode-launcher-title">Ôn câu gắn sao ({starredCount})</span>
            <span className="mode-launcher-sub">
              {starredCount > 0 ? 'Tập trung các câu đã đánh dấu' : 'Chưa có câu gắn sao'}
            </span>
          </span>
        </button>
      </div>

      {/* Inline Preview Flashcard */}
      {previewItem && (
        <section className="preview-flashcard-section" aria-label="Xem trước thẻ ghi nhớ">
          <QuestionCard
            item={previewItem}
            isLearn={false}
            done={false}
            correct={false}
            reveal={previewFlipped}
            selected={new Set()}
            answerOrder={null}
            roundDone={false}
            missedCount={0}
            isStarred={starredIds.has(previewItem.id)}
            onSelectOption={() => {}}
            onRetryMissed={() => {}}
            onFlip={() => setPreviewFlipped((prev) => !prev)}
            onToggleStar={() => onToggleStarById(previewItem.id)}
          />

          <div className="preview-controls-bar">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setPreviewFlipped((prev) => !prev)}
            >
              <RotateIcon size={15} />
              {previewFlipped ? 'Xem câu hỏi' : 'Lật thẻ'}
            </button>

            <div className="preview-nav-group">
              <button
                type="button"
                className="icon-btn"
                aria-label="Thẻ trước"
                disabled={safeIndex === 0}
                onClick={() => goPreview(safeIndex - 1)}
              >
                <ChevronLeftIcon size={18} />
              </button>
              <span className="preview-counter">
                {safeIndex + 1} / {total}
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label="Thẻ tiếp theo"
                disabled={safeIndex === total - 1}
                onClick={() => goPreview(safeIndex + 1)}
              >
                <ChevronRightIcon size={18} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={onStartFlash}
            >
              Mở toàn màn hình
            </button>
          </div>
        </section>
      )}

      {/* Full Terms List in this Study Set */}
      <SetTermsList
        studySet={studySet}
        cards={studySet.cards}
        masteredIds={masteredIds}
        starredIds={starredIds}
        onToggleStarById={onToggleStarById}
        onEditSet={onEditSet}
      />
    </div>
  );
}
