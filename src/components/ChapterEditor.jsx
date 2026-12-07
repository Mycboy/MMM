import { useState } from 'react';
import { BookOpen, Edit3, RotateCcw, Save } from 'lucide-react';
import { countWords } from '../utils/chapterDetector';

function renderHighlightedParagraph(text, query) {
  if (!query || !query.trim()) return text;

  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-xs bg-[#8B5CF6]/35 px-0.5 text-[#F5F5F7]"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export default function ChapterEditor({
  chapter,
  draftTitle,
  draftContent,
  isDirty,
  searchQuery,
  saveError,
  onChangeTitle,
  onChangeContent,
  onSave,
  onDiscard,
}) {
  const [mode, setMode] = useState('read');

  if (!chapter) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-[#292E39] bg-[#171B24]/60 p-8 text-center">
        <BookOpen className="h-6 w-6 text-[#9CA3AF]" />
        <h3 className="mt-3 text-base font-semibold text-[#F5F5F7]">
          Select or add a chapter
        </h3>
        <p className="mt-1 max-w-sm text-xs text-[#9CA3AF]">
          Choose a chapter from the list on the left to read or edit its manuscript text.
        </p>
      </div>
    );
  }

  const draftWordCount = countWords(draftContent);
  const paragraphs = draftContent
    ? draftContent.split(/\n{2,}/).filter((p) => p.trim() !== '')
    : [];

  return (
    <div className="flex flex-col rounded-lg border border-[#292E39] bg-[#171B24]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292E39] px-5 py-3.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-[#F5F5F7]">
              {draftTitle || chapter.title}
            </h3>
            {isDirty && (
              <span className="inline-flex items-center rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-[#9CA3AF]">
            {draftWordCount.toLocaleString()}{' '}
            {draftWordCount === 1 ? 'word' : 'words'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Read / Edit mode toggle */}
          <div className="inline-flex rounded-md border border-[#292E39] bg-[#11141B] p-0.5">
            <button
              type="button"
              onClick={() => setMode('read')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                mode === 'read'
                  ? 'bg-[#171B24] text-[#F5F5F7] border border-[#292E39]'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Read</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                mode === 'edit'
                  ? 'bg-[#171B24] text-[#F5F5F7] border border-[#292E39]'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {isDirty && (
            <button
              type="button"
              onClick={onDiscard}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-[#3A4150] hover:text-[#F5F5F7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Discard</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSave}
            disabled={!isDirty}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
        >
          {saveError}
        </div>
      )}

      {/* Content body */}
      {mode === 'edit' ? (
        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label
              htmlFor="chapter-title-editor"
              className="block text-xs font-medium text-[#9CA3AF]"
            >
              Chapter Title
            </label>
            <input
              id="chapter-title-editor"
              type="text"
              value={draftTitle}
              onChange={(event) => onChangeTitle(event.target.value)}
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-sm font-medium text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="chapter-content-editor"
              className="block text-xs font-medium text-[#9CA3AF]"
            >
              Chapter Text
            </label>
            <textarea
              id="chapter-content-editor"
              rows={18}
              value={draftContent}
              onChange={(event) => onChangeContent(event.target.value)}
              placeholder="Write or edit chapter text..."
              className="w-full resize-y rounded-md border border-[#292E39] bg-[#0D0F14] p-4 text-sm leading-7 text-[#F5F5F7] placeholder-[#9CA3AF]/60 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="max-h-[600px] overflow-y-auto px-6 py-6 sm:px-8">
          {paragraphs.length > 0 ? (
            <div className="mx-auto max-w-3xl space-y-5 text-[15px] leading-7 text-[#E5E7EB]">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {renderHighlightedParagraph(paragraph, searchQuery)}
                </p>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm text-[#9CA3AF]">
                This chapter has no text yet. Switch to{' '}
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="font-medium text-[#8B5CF6] hover:underline"
                >
                  Edit mode
                </button>{' '}
                to add content.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
