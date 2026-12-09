import { BrainIcon, CardStackIcon, LayersIcon, SlidersIcon } from './Icons';

export default function Header({ mode, totalQuestions, showSetupButton, onModeChange, onOpenSetup }) {
  const isLearn = mode === 'learn';

  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark">
          <LayersIcon size={22} />
        </span>
        <div className="brand-text">
          <h1>Ôn tập PMG201c</h1>
          <p className="brand-subtitle">{totalQuestions} câu hỏi ôn thi</p>
        </div>
      </div>

      <div className="header-actions">
        {showSetupButton && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onOpenSetup}
            title="Cấu hình lại phiên học"
          >
            <SlidersIcon size={16} />
            Tùy chọn
          </button>
        )}

        <nav className="mode-tabs" aria-label="Chế độ ôn tập">
          <button
            type="button"
            id="flash"
            className="mode-tab"
            aria-pressed={!isLearn}
            onClick={() => onModeChange('flash')}
          >
            <CardStackIcon size={17} />
            Thẻ ghi nhớ
          </button>
          <button
            type="button"
            id="learn"
            className="mode-tab"
            aria-pressed={isLearn}
            onClick={() => onModeChange('learn')}
          >
            <BrainIcon size={17} />
            Chế độ học
          </button>
        </nav>
      </div>
    </header>
  );
}
