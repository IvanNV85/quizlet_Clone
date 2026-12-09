import { useState } from 'react';
import { ChevronRightIcon, PlusIcon, RotateIcon, SparkleStarIcon } from './Icons';

export default function HomeHero({
  defaultSet,
  defaultSummary,
  totalSets,
  totalCards,
  onStartDefault,
  onCreateSet,
}) {
  const [previewFlipped, setPreviewFlipped] = useState(false);

  return (
    <section id="home-hero" className="hero-block" aria-label="Giới thiệu">
      <div>
        <span className="badge">
          {totalSets} bộ học phần · {totalCards} thẻ · Lưu tự động
        </span>
        <h2 className="hero-title">
          Nền tảng <span className="hero-highlight">Ôn tập thông minh</span> cho mọi bộ thẻ của bạn
        </h2>
        <p className="hero-desc">
          Học nhanh với thẻ ghi nhớ lật 3D, luyện trắc nghiệm chấm điểm tức thì, dán dữ liệu từ Excel/Quizlet hoặc import file JSON chỉ trong vài giây.
        </p>

        <div className="hero-cta">
          {defaultSet && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onStartDefault(defaultSet.id)}
            >
              {defaultSummary?.inProgress ? 'Học tiếp PMG201c' : 'Bắt đầu học PMG201c'}
              <ChevronRightIcon size={18} />
            </button>
          )}
          <button type="button" className="btn" onClick={onCreateSet}>
            <PlusIcon size={18} />
            Tạo bộ thẻ mới
          </button>
        </div>
      </div>

      <div className="hero-visual">
        <SparkleStarIcon size={30} className="sparkle-deco sparkle-tl" />
        <SparkleStarIcon size={26} className="sparkle-deco sparkle-br" />

        <div
          className="mini-flashcard-scene"
          onClick={() => setPreviewFlipped((prev) => !prev)}
          role="button"
          tabIndex={0}
          aria-pressed={previewFlipped}
          aria-label="Thẻ ghi nhớ xem trước, nhấn để lật"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setPreviewFlipped((prev) => !prev);
            }
          }}
        >
          <div className={`mini-flashcard-inner${previewFlipped ? ' is-flipped' : ''}`}>
            <div className="mini-flashcard-face mini-flashcard-front">
              <span className="badge">Thẻ mẫu · Mặt trước</span>
              <p className="mini-flashcard-q">
                What is a key output of the Define Scope process?
              </p>
              <span className="mini-flashcard-tip">
                <RotateIcon size={14} />
                Nhấn để lật xem đáp án
              </span>
            </div>

            <div className="mini-flashcard-face mini-flashcard-back">
              <span className="badge answer">Đáp án</span>
              <p className="mini-flashcard-a">Project Scope Statement</p>
              <p className="mini-flashcard-exp">
                Mô tả phạm vi dự án, sản phẩm bàn giao và các phần loại trừ.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
