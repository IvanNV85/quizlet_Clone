import AuthModal from '../components/AuthModal';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import SyncCodeModal from '../components/SyncCodeModal';

export default function MainLayout({
  activeView,
  title,
  subtitle,
  mode,
  searchQuery,
  sidebarOpen,
  homeSection,
  sets,
  activeSetId,
  syncNotice,
  syncEnabled,
  syncCode,
  syncModalOpen,
  authOpen,
  onToggleSidebar,
  onCloseMobileSidebar,
  onSearchChange,
  onNavigateHome,
  onBackToLibrary,
  onBackToOverview,
  onModeChange,
  onSelectSet,
  onCreateSet,
  onOpenSyncModal,
  onCloseSyncModal,
  onSaveSyncCode,
  onCloseAuth,
  children,
}) {
  return (
    <div className="app-shell">
      <Header
        activeView={activeView}
        title={title}
        subtitle={subtitle}
        mode={mode}
        searchQuery={searchQuery}
        syncEnabled={syncEnabled}
        syncCode={syncCode}
        onToggleSidebar={onToggleSidebar}
        onSearchChange={onSearchChange}
        onBackToLibrary={onBackToLibrary}
        onBackToOverview={onBackToOverview}
        onModeChange={onModeChange}
        onCreateSet={onCreateSet}
        onOpenSyncModal={onOpenSyncModal}
      />

      <div className="app-body">
        <Sidebar
          isOpen={sidebarOpen}
          activeView={activeView}
          homeSection={homeSection}
          sets={sets}
          activeSetId={activeSetId}
          onCloseMobile={onCloseMobileSidebar}
          onNavigateHome={onNavigateHome}
          onSelectSet={onSelectSet}
          onCreateSet={onCreateSet}
        />

        <main className="main-content">
          {syncNotice && (
            <p className="sync-banner" role="status">
              {syncNotice}
            </p>
          )}
          {children}
        </main>
      </div>

      {authOpen && <AuthModal onClose={onCloseAuth} />}
      {syncModalOpen && (
        <SyncCodeModal
          currentCode={syncCode}
          onSaveCode={onSaveSyncCode}
          onClose={onCloseSyncModal}
        />
      )}
    </div>
  );
}
