import {
  ArrowLeftIcon,
  BrainIcon,
  CardStackIcon,
  CloseIcon,
  CloudSyncIcon,
  MenuIcon,
  PlusIcon,
  QuizzleLogoIcon,
  SearchIcon,
} from './Icons';

export default function Header({
  activeView,
  title,
  subtitle,
  mode,
  searchQuery,
  syncEnabled,
  syncCode,
  onToggleSidebar,
  onSearchChange,
  onBackToLibrary,
  onBackToOverview,
  onModeChange,
  onCreateSet,
  onOpenSyncModal,
}) {
  const isLearn = mode === 'learn';

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSidebar}
          aria-label="Đóng hoặc mở menu bên"
          title="Đóng hoặc mở menu"
        >
          <MenuIcon size={18} />
        </button>

        <button
          type="button"
          className="brand-button"
          onClick={onBackToLibrary}
          title="Về trang chủ Quizzle"
        >
          <span className="brand-mark">
            <QuizzleLogoIcon size={21} />
          </span>
          <span className="brand-wordmark">Quizzle</span>
        </button>

        {activeView !== 'library' && (
          <div className="header-context">
            <span className="header-divider" aria-hidden="true">/</span>
            <div className="header-context-text">
              <span className="header-context-title">{title}</span>
              {subtitle && <span className="header-context-sub">{subtitle}</span>}
            </div>
          </div>
        )}
      </div>

      <div className="header-search" role="search">
        <SearchIcon size={17} />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm kiếm bộ học phần, môn học..."
          aria-label="Tìm kiếm bộ học phần"
        />
        {searchQuery && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => onSearchChange('')}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>

      <div className="header-actions">
        {activeView === 'study' ? (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onBackToOverview}
              aria-label="Quay lại tổng quan học phần"
            >
              <ArrowLeftIcon size={16} />
              Học phần
            </button>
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
          </>
        ) : (
          <>
            {syncEnabled && (
              <button
                type="button"
                className={`btn btn-ghost${syncCode ? ' is-sync-active' : ''}`}
                onClick={onOpenSyncModal}
                title={syncCode ? `Đang đồng bộ theo mã: ${syncCode}` : 'Đồng bộ tiến độ giữa các thiết bị'}
              >
                <CloudSyncIcon size={16} />
                {syncCode ? `Mã: ${syncCode}` : 'Đồng bộ'}
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={onCreateSet}>
              <PlusIcon size={17} />
              Tạo bộ thẻ
            </button>
          </>
        )}
      </div>
    </header>
  );
}
