import { useMemo, useState } from 'react';
import { useStudySession } from './hooks/useStudySession';
import { useStudySets } from './hooks/useStudySets';
import MainLayout from './layouts/MainLayout';
import { isSupabaseConfigured } from './lib/supabase';
import LibraryPage from './pages/LibraryPage';
import SetEditorPage from './pages/SetEditorPage';
import SetOverviewPage from './pages/SetOverviewPage';
import StudyPage from './pages/StudyPage';
import { exportSetToJson } from './utils/importExport';
import {
  loadActiveSetId,
  loadAllProgressSummary,
  loadSets,
  loadSyncCode,
  saveActiveSetId,
  saveSyncCode,
} from './utils/storage';

export default function App() {
  const [syncCode, setSyncCode] = useState(() => loadSyncCode());
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const { sets, user, syncNotice, remoteSummary, saveSet, removeSet, importJsonSet } = useStudySets(syncCode);

  const [activeSetId, setActiveSetId] = useState(() => {
    const savedId = loadActiveSetId();
    const initialSets = loadSets();
    return savedId && initialSets.some((s) => s.id === savedId) ? savedId : null;
  });

  const [activeView, setActiveView] = useState(() => {
    const savedId = loadActiveSetId();
    const initialSets = loadSets();
    return savedId && initialSets.some((s) => s.id === savedId) ? 'set-overview' : 'library';
  });

  const [editingSet, setEditingSet] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [homeSection, setHomeSection] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const activeSet = useMemo(
    () => sets.find((s) => s.id === activeSetId) || null,
    [sets, activeSetId]
  );

  const session = useStudySession({
    activeSet,
    activeView,
    user,
    syncCode,
    onOpenStudy: () => setActiveView('study'),
    onOpenOverview: () => setActiveView('set-overview'),
  });

  const progressSummary = useMemo(() => {
    const localSummary = loadAllProgressSummary(sets);
    if (!user?.id && !syncCode) return localSummary;
    const merged = { ...localSummary };
    for (const [setId, item] of Object.entries(remoteSummary)) {
      const local = merged[setId];
      if (!local || item.masteredCount >= local.masteredCount) {
        merged[setId] = item;
      }
    }
    return merged;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sets, session.progressVersion, user, syncCode, remoteSummary]);

  const closeSidebarOnMobile = () => {
    if (window.innerWidth < 900) setSidebarOpen(false);
  };

  const handleSelectSet = (setId) => {
    session.clearPendingTimer();
    setActiveSetId(setId);
    saveActiveSetId(setId);
    setActiveView('set-overview');
    closeSidebarOnMobile();
  };

  const handleNavigateHome = (section = 'home') => {
    session.clearPendingTimer();
    saveActiveSetId(null);
    setActiveSetId(null);
    setEditingSet(null);
    setHomeSection(section);
    setActiveView('library');
    closeSidebarOnMobile();
  };

  const handleOpenCreateSet = () => {
    setEditingSet(null);
    setActiveView('editor');
    closeSidebarOnMobile();
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim() && activeView !== 'library') {
      session.clearPendingTimer();
      saveActiveSetId(null);
      setActiveSetId(null);
      setEditingSet(null);
      setHomeSection('library');
      setActiveView('library');
    }
  };

  const handleSaveSet = async (savedSet) => {
    await saveSet(savedSet);
    setEditingSet(null);
    setActiveView('library');
  };

  const handleDeleteSet = async (setId) => {
    await removeSet(setId);
    if (activeSetId === setId) {
      handleNavigateHome('library');
    }
  };

  let headerTitle = 'Thư viện học phần';
  let headerSubtitle = `${sets.length} bộ thẻ · Lưu tiến độ tự động`;
  if (activeView === 'editor') {
    headerTitle = editingSet ? 'Chỉnh sửa bộ thẻ' : 'Tạo bộ thẻ mới';
    headerSubtitle = 'Nhập từng thẻ hoặc dán nhanh từ Excel / Quizlet';
  } else if ((activeView === 'study' || activeView === 'set-overview') && activeSet) {
    headerTitle = activeSet.title;
    headerSubtitle = `${session.studyCards.length} thẻ`;
  }

  return (
    <MainLayout
      activeView={activeView}
      title={headerTitle}
      subtitle={headerSubtitle}
      mode={session.mode}
      searchQuery={searchQuery}
      sidebarOpen={sidebarOpen}
      homeSection={homeSection}
      sets={sets}
      activeSetId={activeSetId}
      syncNotice={syncNotice}
      syncEnabled={isSupabaseConfigured}
      syncCode={syncCode}
      syncModalOpen={syncModalOpen}
      authOpen={authOpen}
      onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      onCloseMobileSidebar={() => setSidebarOpen(false)}
      onSearchChange={handleSearchChange}
      onNavigateHome={handleNavigateHome}
      onBackToLibrary={() => handleNavigateHome('home')}
      onBackToOverview={session.backToOverview}
      onModeChange={session.handleModeChange}
      onSelectSet={handleSelectSet}
      onCreateSet={handleOpenCreateSet}
      onOpenSyncModal={() => setSyncModalOpen(true)}
      onCloseSyncModal={() => setSyncModalOpen(false)}
      onSaveSyncCode={(code) => {
        saveSyncCode(code);
        setSyncCode(code);
      }}
      onCloseAuth={() => setAuthOpen(false)}
    >
      {activeView === 'library' && (
        <LibraryPage
          homeSection={homeSection}
          searchQuery={searchQuery}
          sets={sets}
          progressSummary={progressSummary}
          onSelectSet={handleSelectSet}
          onCreateSet={handleOpenCreateSet}
          onEditSet={(set) => {
            setEditingSet(set);
            setActiveView('editor');
          }}
          onDeleteSet={handleDeleteSet}
          onExportSet={exportSetToJson}
          onImportJsonFile={importJsonSet}
          onClearSearch={() => setSearchQuery('')}
        />
      )}

      {activeView === 'set-overview' && activeSet && (
        <SetOverviewPage
          studySet={activeSet}
          studyCards={session.studyCards}
          masteredIds={session.masteredIds}
          masteredCount={session.masteredIds.size}
          starredIds={session.starredIds}
          hasSavedProgress={session.masteredIds.size > 0 || session.results.size > 0}
          onStartFlash={session.startFlashMode}
          onStartLearn={session.startLearnMode}
          onStartStarredLearn={session.startStarredLearn}
          onEditSet={(set) => {
            setEditingSet(set);
            setActiveView('editor');
          }}
          onExportSet={exportSetToJson}
          onResetProgress={() => session.resetProgress(true)}
          onToggleStarById={session.handleToggleStarById}
        />
      )}

      {activeView === 'editor' && (
        <SetEditorPage
          initialSet={editingSet}
          onSave={handleSaveSet}
          onCancel={() => {
            setEditingSet(null);
            setActiveView('library');
          }}
        />
      )}

      {activeView === 'study' && activeSet && (
        <StudyPage session={session} totalCards={session.studyCards.length} />
      )}
    </MainLayout>
  );
}
