import { BrainIcon, CardStackIcon, ChevronRightIcon, StarIcon, UploadIcon } from './Icons';

export default function BentoHighlights({
  totalCards,
  totalMastered,
  totalStarred,
  resumeSet,
  onSelectSet,
  onCreateSet,
  onTriggerImport,
}) {
  const masteredPercent = totalCards > 0 ? Math.round((totalMastered / totalCards) * 100) : 0;

  return (
    <section id="home-features" className="bento-grid" aria-label="Tổng quan và tính năng">
      <article className="card bento-card bento-wide">
        <div className="bento-head">
          <span className="badge answer">Tiến độ của bạn</span>
          <span className="stat-pill star">
            <StarIcon size={13} filled={totalStarred > 0} />
            {totalStarred} câu gắn sao
          </span>
        </div>
        <h3 className="bento-title">
          Đã thuộc {totalMastered} / {totalCards} thẻ ({masteredPercent}%)
        </h3>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${masteredPercent}%` }} />
        </div>
        <p className="bento-desc">
          Mọi câu trả lời đúng và danh sách gắn sao được tự động lưu trên trình duyệt của bạn.
        </p>
        {resumeSet && (
          <button
            type="button"
            className="btn btn-primary bento-btn"
            onClick={() => onSelectSet(resumeSet.id)}
          >
            Học tiếp: {resumeSet.title}
            <ChevronRightIcon size={16} />
          </button>
        )}
      </article>

      <article className="card bento-card">
        <div className="bento-icon-box">
          <UploadIcon size={20} />
        </div>
        <h3 className="bento-title">Tạo &amp; Dán siêu tốc</h3>
        <p className="bento-desc">
          Dán trực tiếp bảng từ vựng từ Excel/Quizlet hoặc nhập file <code>.json</code> có sẵn.
        </p>
        <div className="bento-actions">
          <button type="button" className="btn btn-ghost" onClick={onCreateSet}>
            Dán từ Excel
          </button>
          <button type="button" className="btn btn-ghost" onClick={onTriggerImport}>
            Import .json
          </button>
        </div>
      </article>

      <article className="card bento-card">
        <div className="bento-icon-box is-pink">
          <BrainIcon size={20} />
        </div>
        <h3 className="bento-title">2 Chế độ học linh hoạt</h3>
        <p className="bento-desc">
          Lật thẻ ghi nhớ 3D mượt mà hoặc luyện trắc nghiệm kèm chấm điểm và làm lại câu sai.
        </p>
        <div className="bento-tags">
          <span className="stat-pill">
            <CardStackIcon size={13} />
            Thẻ 3D
          </span>
          <span className="stat-pill correct">Làm lại câu sai</span>
        </div>
      </article>
    </section>
  );
}
