import {
  AlertCircle,
  CheckSquare,
  Film,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
} from 'lucide-react';

export default function SceneSelector({
  chapters,
  selectedChapterId,
  onSelectChapter,
  scenes,
  selectedSceneIds,
  onToggleScene,
  onSelectAllScenes,
  onClearSelectedScenes,
  sceneStoryboards,
  failedSceneIds,
  isGenerating,
  onGenerateSelected,
  onRegenerateScene,
}) {
  const selectedSet = new Set(selectedSceneIds);
  const failedSet = new Set(failedSceneIds || []);

  return (
    <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292E39] pb-4">
        <div className="space-y-0.5">
          <h4 className="text-sm font-semibold text-[#F5F5F7]">
            Scene Selection &amp; Generation
          </h4>
          <p className="text-xs text-[#9CA3AF]">
            Select individual scenes or multiple scenes to plan panels without processing the entire novel at once.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedChapterId}
            onChange={(e) => onSelectChapter(e.target.value)}
            disabled={isGenerating}
            aria-label="Filter scenes by chapter"
            className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="all">All Analyzed Chapters ({chapters.length})</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onSelectAllScenes}
            disabled={isGenerating || scenes.length === 0}
            className="h-9 rounded-md border border-[#292E39] bg-[#11141B] px-3 text-xs font-medium text-[#F5F5F7] hover:border-[#3A4150] disabled:opacity-45"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={onClearSelectedScenes}
            disabled={isGenerating || selectedSceneIds.length === 0}
            className="h-9 rounded-md border border-[#292E39] bg-[#11141B] px-3 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7] disabled:opacity-45"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={onGenerateSelected}
            disabled={isGenerating || selectedSceneIds.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#8B5CF6] px-4 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isGenerating
                ? 'Generating...'
                : `Generate Storyboard (${selectedSceneIds.length})`}
            </span>
          </button>
        </div>
      </div>

      {scenes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#292E39] bg-[#11141B]/60 px-6 py-10 text-center">
          <Film className="h-6 w-6 text-[#9CA3AF]" />
          <p className="mt-3 text-sm font-medium text-[#F5F5F7]">
            No analyzed scenes available yet
          </p>
          <p className="mt-1 max-w-md text-xs text-[#9CA3AF]">
            Run Story Analysis on at least one chapter in the Story &amp; Analysis tab to detect scenes before generating a storyboard.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#292E39]/70 rounded-md border border-[#292E39] bg-[#11141B]">
          {scenes.map((scene, idx) => {
            const isSelected = selectedSet.has(scene.sceneId);
            const existingBoard = sceneStoryboards?.[scene.sceneId];
            const hasFailed = failedSet.has(scene.sceneId);
            const panelCount = existingBoard?.panels?.length || 0;

            return (
              <li
                key={`${scene.chapterId}-${scene.sceneId}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() => onToggleScene(scene.sceneId)}
                  disabled={isGenerating}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left focus:outline-none"
                >
                  {isSelected ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#F5F5F7]">
                        {scene.sceneTitle}
                      </span>
                      <span className="rounded border border-[#292E39] bg-[#171B24] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                        {scene.chapterTitle}
                      </span>
                      <span className="text-[11px] text-[#9CA3AF]">
                        {scene.location}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#9CA3AF]">
                      Characters:{' '}
                      {scene.charactersPresent?.length > 0
                        ? scene.charactersPresent.join(', ')
                        : 'Not specified'}{' '}
                      • {(scene.events || []).length} key beats
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2.5">
                  {hasFailed ? (
                    <span className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-300">
                      <AlertCircle className="h-3 w-3" />
                      <span>Failed</span>
                    </span>
                  ) : panelCount > 0 ? (
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      {panelCount} {panelCount === 1 ? 'panel' : 'panels'}
                    </span>
                  ) : (
                    <span className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
                      Not planned
                    </span>
                  )}

                  {panelCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onRegenerateScene(scene)}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50 disabled:opacity-45"
                    >
                      <RefreshCw className="h-3 w-3 text-[#8B5CF6]" />
                      <span>Regenerate</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
