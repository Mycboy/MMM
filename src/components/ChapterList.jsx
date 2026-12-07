import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { countWords } from '../utils/chapterDetector';

function countMatches(text, query) {
  if (!query || !text) return 0;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  let count = 0;
  let index = 0;
  while ((index = lowerText.indexOf(lowerQuery, index)) !== -1) {
    count += 1;
    index += lowerQuery.length;
  }
  return count;
}

export default function ChapterList({
  chapters,
  selectedChapterId,
  searchQuery,
  onSelectChapter,
  onRenameChapter,
  onAddChapter,
  onRequestDeleteChapter,
}) {
  const [editingId, setEditingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  const startRename = (chapter) => {
    setEditingId(chapter.id);
    setRenameDraft(chapter.title);
  };

  const cancelRename = () => {
    setEditingId(null);
    setRenameDraft('');
  };

  const commitRename = (chapterId) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    onRenameChapter(chapterId, trimmed);
    setEditingId(null);
    setRenameDraft('');
  };

  const trimmedQuery = searchQuery.trim();

  return (
    <aside className="flex flex-col rounded-lg border border-[#292E39] bg-[#171B24]">
      <div className="flex items-center justify-between border-b border-[#292E39] px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[#F5F5F7]">Chapters</h3>
          <span className="rounded border border-[#292E39] bg-[#11141B] px-1.5 py-0.5 text-[11px] font-medium text-[#9CA3AF]">
            {chapters.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddChapter}
          className="inline-flex items-center gap-1 rounded-md border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#8B5CF6]/50 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#8B5CF6]" />
          <span>Add</span>
        </button>
      </div>

      {chapters.length === 0 ? (
        <div className="p-6 text-center space-y-3">
          <p className="text-xs text-[#9CA3AF]">No chapters in this story yet.</p>
          <button
            type="button"
            onClick={onAddChapter}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Chapter</span>
          </button>
        </div>
      ) : (
        <ul className="max-h-[540px] divide-y divide-[#292E39]/60 overflow-y-auto p-2 space-y-1">
          {chapters.map((chapter, index) => {
            const isSelected = chapter.id === selectedChapterId;
            const isEditing = editingId === chapter.id;
            const words = countWords(chapter.content);
            const matches = trimmedQuery
              ? countMatches(chapter.title, trimmedQuery) +
                countMatches(chapter.content, trimmedQuery)
              : 0;

            return (
              <li
                key={chapter.id}
                className={`rounded-md border transition-colors ${
                  isSelected
                    ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15'
                    : 'border-transparent hover:bg-[#11141B]/80'
                }`}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5 p-2">
                    <input
                      type="text"
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          commitRename(chapter.id);
                        } else if (event.key === 'Escape') {
                          cancelRename();
                        }
                      }}
                      autoFocus
                      aria-label="Rename chapter"
                      className="h-8 min-w-0 flex-1 rounded border border-[#8B5CF6] bg-[#0D0F14] px-2 text-xs text-[#F5F5F7] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(chapter.id)}
                      aria-label="Save chapter name"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={cancelRename}
                      aria-label="Cancel rename"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:text-[#F5F5F7]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() => onSelectChapter(chapter.id)}
                      className="min-w-0 flex-1 text-left focus:outline-none"
                    >
                      <p className="truncate text-xs font-medium text-[#F5F5F7]">
                        {chapter.title || `Chapter ${index + 1}`}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                        <span>{words.toLocaleString()} words</span>
                        {trimmedQuery && matches > 0 && (
                          <span className="rounded bg-[#8B5CF6]/20 px-1.5 py-0.2 text-[10px] font-medium text-[#C4B5FD]">
                            {matches} {matches === 1 ? 'match' : 'matches'}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => startRename(chapter)}
                        aria-label={`Rename ${chapter.title}`}
                        className="rounded p-1 text-[#9CA3AF] transition-colors hover:bg-[#171B24] hover:text-[#F5F5F7]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteChapter(chapter)}
                        aria-label={`Delete ${chapter.title}`}
                        className="rounded p-1 text-[#9CA3AF] transition-colors hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
