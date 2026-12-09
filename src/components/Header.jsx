import {
  ArrowLeftIcon,
  BrainIcon,
  CardStackIcon,
  LayersIcon,
  SlidersIcon,
} from './Icons';

export default function Header({
  activeView,
  title,
  subtitle,
  mode,
  showSetupButton,
  onBackToLibrary,
  onModeChange,
  onOpenSetup,
}) {
  const isLearn = mode === 'learn';

  return (
    <header className="app-header">
      <div className="brand">
        {activeView === 'library' ? (
          <span className="brand-mark">
            <LayersIcon size={22} />
          </span>
        ) : (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onBackToLibrary}
            aria-label="Quay lại thư viện"
          >
            <ArrowLeftIcon size={16} />
            Thư viện
          </button>
        )}

        <div className="brand-text">
          <h1>{title}</h1>
          {subtitle && <p className="brand-subtitle">{subtitle}</p>}
        </div>
      </div>

      {activeView === 'study' && (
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
      )}
    </header>
  );
}
