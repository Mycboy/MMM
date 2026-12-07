import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookText,
  FileText,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import ChapterList from './ChapterList';
import ChapterEditor from './ChapterEditor';
import { generateChapterId } from '../utils/chapterDetector';

function countMatchesInStory(chapters, query) {
  if (!query || !query.trim()) return { totalMatches: 0, matchingChapters: 0 };
  const lowerQuery = query.trim().toLowerCase();

  let totalMatches = 0;
  let matchingChapters = 0;

  for (const chapter of chapters) {
    let chapterMatches = 0;
    const haystack = `${chapter.title || ''}\n${chapter.content || ''}`.toLowerCase();
    let idx = 0;
    while ((idx = haystack.indexOf(lowerQuery, idx)) !== -1) {
      chapterMatches += 1;
      idx += lowerQuery.length;
    }
    if (chapterMatches > 0) {
      totalMatches += chapterMatches;
      matchingChapters += 1;
    }
  }

  return { totalMatches, matchingChapters };
}

export default function StoryPreview({
  story,
  onUpdateChapters,
  onReplaceStory,
  onRemoveStory,
}) {
  const firstChapter = story.chapters[0] || null;

  const [selectedChapterId, setSelectedChapterId] = useState(
    () => firstChapter?.id || null,
  );
  const [draftTitle, setDraftTitle] = useState(
    () => firstChapter?.title || '',
  );
  const [draftContent, setDraftContent] = useState(
    () => firstChapter?.content || '',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [saveError, setSaveError] = useState('');

  const [chapterToDelete, setChapterToDelete] = useState(null);
  const [confirmRemoveStory, setConfirmRemoveStory] = useState(false);
  const [pendingSwitchChapterId, setPendingSwitchChapterId] = useState(null);

  const selectedChapter = useMemo(
    () => story.chapters.find((c) => c.id === selectedChapterId) || null,
    [story.chapters, selectedChapterId],
  );

  const isDirty = Boolean(
    selectedChapter &&
      (draftTitle !== selectedChapter.title ||
        draftContent !== selectedChapter.content),
  );

  const searchStats = useMemo(
    () => countMatchesInStory(story.chapters, searchQuery),
    [story.chapters, searchQuery],
  );

  const loadChapterIntoDraft = (chapter) => {
    setSelectedChapterId(chapter ? chapter.id : null);
    setDraftTitle(chapter ? chapter.title : '');
    setDraftContent(chapter ? chapter.content : '');
    setSaveError('');
  };

  const handleSelectChapter = (chapterId) => {
    if (chapterId === selectedChapterId) return;
    if (isDirty) {
      setPendingSwitchChapterId(chapterId);
      return;
    }
    const target = story.chapters.find((c) => c.id === chapterId) || null;
    loadChapterIntoDraft(target);
  };

  const handleSaveCurrentChapter = () => {
    if (!selectedChapter) return true;
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) {
      setSaveError('Chapter title cannot be empty.');
      return false;
    }

    const nextChapters = story.chapters.map((chap) =>
      chap.id === selectedChapter.id
        ? { ...chap, title: trimmedTitle, content: draftContent }
        : chap,
    );

    try {
      onUpdateChapters(nextChapters);
      setDraftTitle(trimmedTitle);
      setSaveError('');
      return true;
    } catch (err) {
      setSaveError(
        err?.message || 'Unable to save chapter changes to localStorage.',
      );
      return false;
    }
  };

  const handleDiscardCurrentChapter = () => {
    if (!selectedChapter) return;
    setDraftTitle(selectedChapter.title);
    setDraftContent(selectedChapter.content);
    setSaveError('');
  };

  const handleRenameChapter = (chapterId, newTitle) => {
    const nextChapters = story.chapters.map((chap) =>
      chap.id === chapterId ? { ...chap, title: newTitle } : chap,
    );

    try {
      onUpdateChapters(nextChapters);
      if (chapterId === selectedChapterId) {
        setDraftTitle(newTitle);
      }
      setSaveError('');
    } catch (err) {
      setSaveError(err?.message || 'Unable to rename chapter.');
    }
  };

  const handleAddChapter = () => {
    const newChapter = {
      id: generateChapterId(),
      title: `Chapter ${story.chapters.length + 1}`,
      content: '',
      order: story.chapters.length,
    };

    const nextChapters = [...story.chapters, newChapter];
    try {
      onUpdateChapters(nextChapters);
      loadChapterIntoDraft(newChapter);
    } catch (err) {
      setSaveError(err?.message || 'Unable to add chapter.');
    }
  };

  const handleConfirmDeleteChapter = () => {
    if (!chapterToDelete) return;
    const deletedId = chapterToDelete.id;
    const nextChapters = story.chapters.filter((chap) => chap.id !== deletedId);

    try {
      onUpdateChapters(nextChapters);
      if (selectedChapterId === deletedId) {
        loadChapterIntoDraft(nextChapters[0] || null);
      }
      setChapterToDelete(null);
      setSaveError('');
    } catch (err) {
      setSaveError(err?.message || 'Unable to delete chapter.');
      setChapterToDelete(null);
    }
  };

  const handleResolveSwitch = (action) => {
    const target =
      story.chapters.find((c) => c.id === pendingSwitchChapterId) || null;
    if (action === 'save') {
      const saved = handleSaveCurrentChapter();
      if (!saved) {
        setPendingSwitchChapterId(null);
        return;
      }
    }
    loadChapterIntoDraft(target);
    setPendingSwitchChapterId(null);
  };

  return (
    <div className="space-y-5">
      {/* Document Summary Header */}
      <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-semibold text-[#F5F5F7]">
                  {story.originalFileName}
                </h3>
                <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  {story.fileType}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1">
                  <BookText className="h-3.5 w-3.5" />
                  <span>{story.wordCount.toLocaleString()} total words</span>
                </span>
                <span>•</span>
                <span>
                  {story.chapters.length}{' '}
                  {story.chapters.length === 1 ? 'chapter' : 'chapters'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReplaceStory}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#8B5CF6]/50 hover:bg-[#1E2330]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Import / Replace Story</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemoveStory(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove Document</span>
            </button>
          </div>
        </div>

        {/* Search within story */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#292E39] pt-4">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search within story chapters..."
              aria-label="Search within story"
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] pl-9 pr-8 text-sm text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear story search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchQuery.trim() && (
            <p className="text-xs text-[#9CA3AF]">
              {searchStats.totalMatches > 0
                ? `${searchStats.totalMatches} ${
                    searchStats.totalMatches === 1 ? 'match' : 'matches'
                  } across ${searchStats.matchingChapters} ${
                    searchStats.matchingChapters === 1 ? 'chapter' : 'chapters'
                  }`
                : 'No matches found in story'}
            </p>
          )}
        </div>
      </section>

      {/* Two-column reader & editor */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 xl:col-span-3">
          <ChapterList
            chapters={story.chapters}
            selectedChapterId={selectedChapterId}
            searchQuery={searchQuery}
            onSelectChapter={handleSelectChapter}
            onRenameChapter={handleRenameChapter}
            onAddChapter={handleAddChapter}
            onRequestDeleteChapter={setChapterToDelete}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9">
          <ChapterEditor
            chapter={selectedChapter}
            draftTitle={draftTitle}
            draftContent={draftContent}
            isDirty={isDirty}
            searchQuery={searchQuery}
            saveError={saveError}
            onChangeTitle={setDraftTitle}
            onChangeContent={setDraftContent}
            onSave={handleSaveCurrentChapter}
            onDiscard={handleDiscardCurrentChapter}
          />
        </div>
      </div>

      {/* Delete chapter confirmation modal */}
      {chapterToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-chapter-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setChapterToDelete(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-400">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h4
                id="delete-chapter-title"
                className="text-base font-semibold text-[#F5F5F7]"
              >
                Delete Chapter
              </h4>
            </div>
            <p className="text-sm text-[#9CA3AF]">
              Delete{' '}
              <span className="font-medium text-[#F5F5F7]">
                &ldquo;{chapterToDelete.title}&rdquo;
              </span>
              ? This chapter&apos;s text will be removed from the project.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChapterToDelete(null)}
                className="rounded-md border border-[#292E39] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteChapter}
                className="rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
              >
                Delete Chapter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove entire document confirmation modal */}
      {confirmRemoveStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-story-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setConfirmRemoveStory(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-400">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h4
                id="remove-story-title"
                className="text-base font-semibold text-[#F5F5F7]"
              >
                Remove Imported Story
              </h4>
            </div>
            <p className="text-sm text-[#9CA3AF]">
              Remove{' '}
              <span className="font-medium text-[#F5F5F7]">
                {story.originalFileName}
              </span>{' '}
              and all its chapters from this project?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRemoveStory(false)}
                className="rounded-md border border-[#292E39] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRemoveStory(false);
                  onRemoveStory();
                }}
                className="rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
              >
                Remove Story
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved changes prompt when switching chapters */}
      {pendingSwitchChapterId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-switch-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setPendingSwitchChapterId(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] p-5 shadow-2xl space-y-4">
            <h4
              id="unsaved-switch-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              Unsaved Chapter Changes
            </h4>
            <p className="text-sm text-[#9CA3AF]">
              You have unsaved edits in{' '}
              <span className="font-medium text-[#F5F5F7]">
                {selectedChapter?.title}
              </span>
              . Save them before switching chapters?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingSwitchChapterId(null)}
                className="rounded-md border border-[#292E39] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleResolveSwitch('discard')}
                className="rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:bg-[#1E2330]"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => handleResolveSwitch('save')}
                className="rounded-md bg-[#8B5CF6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#7C3AED]"
              >
                Save &amp; Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
