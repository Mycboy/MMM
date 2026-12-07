import { Layers, Plus, RefreshCw } from 'lucide-react';
import PanelCard from './PanelCard';

export default function StoryboardEditor({
  format,
  orderedScenes,
  sceneStoryboards,
  characterBible,
  regeneratingPanelId,
  isGenerating,
  onAddPanel,
  onRegenerateScene,
  onMovePanel,
  onEditPanel,
  onEditDialogue,
  onSplitPanel,
  onCombineWithNext,
  onRegeneratePanel,
  onGenerateArtwork,
  onRemovePanel,
}) {
  const plannedScenes = orderedScenes.filter(
    (scene) => (sceneStoryboards?.[scene.sceneId]?.panels?.length || 0) > 0,
  );

  if (plannedScenes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
        <Layers className="h-6 w-6 text-[#9CA3AF]" />
        <h4 className="mt-3 text-base font-semibold text-[#F5F5F7]">
          No storyboard panels planned yet
        </h4>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
          Select one or more scenes above and click <strong>Generate Storyboard</strong> to create your {format === 'manhwa' ? 'vertical-scroll Manhwa' : 'right-to-left Manga'} panel plan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {plannedScenes.map((scene) => {
        const board = sceneStoryboards[scene.sceneId];
        const panels = board.panels || [];

        return (
          <section
            key={scene.sceneId}
            className="rounded-lg border border-[#292E39] bg-[#11141B]/70 p-5 space-y-5"
          >
            {/* Scene Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292E39] pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-semibold text-[#F5F5F7]">
                    {scene.sceneTitle}
                  </h4>
                  <span className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
                    {scene.chapterTitle}
                  </span>
                  <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 text-[11px] font-medium text-[#C4B5FD]">
                    {panels.length} {panels.length === 1 ? 'panel' : 'panels'}
                  </span>
                  <span className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                    {format === 'manhwa'
                      ? 'Vertical Scroll • Full Color'
                      : 'Right-to-Left • B&W Page Flow'}
                  </span>
                </div>
                {board.omissionsNote && board.omissionsNote !== 'None' && (
                  <p className="text-[11px] text-amber-300">
                    Adaptation omissions note: {board.omissionsNote}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddPanel(scene)}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50 disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>Add Panel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRegenerateScene(scene)}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50 disabled:opacity-45"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>Regenerate Scene</span>
                </button>
              </div>
            </div>

            {/* Panels list (Manhwa uses taller vertical rhythm spacing) */}
            <div className={format === 'manhwa' ? 'space-y-6' : 'space-y-4'}>
              {panels.map((panel, idx) => (
                <PanelCard
                  key={panel.panelId}
                  panel={panel}
                  index={idx}
                  totalInScene={panels.length}
                  characterBible={characterBible}
                  isRegenerating={regeneratingPanelId === panel.panelId}
                  onMoveUp={() => onMovePanel(scene.sceneId, idx, idx - 1)}
                  onMoveDown={() => onMovePanel(scene.sceneId, idx, idx + 1)}
                  onEditPanel={(target) => onEditPanel(scene.sceneId, target)}
                  onEditDialogue={(target) =>
                    onEditDialogue(scene.sceneId, target)
                  }
                  onSplitPanel={(panelId) =>
                    onSplitPanel(scene.sceneId, panelId)
                  }
                  onCombineWithNext={(panelId) =>
                    onCombineWithNext(scene.sceneId, panelId)
                  }
                  onRegeneratePanel={(target) =>
                    onRegeneratePanel(scene, target)
                  }
                  onGenerateArtwork={onGenerateArtwork}
                  onRemovePanel={(target) =>
                    onRemovePanel(scene.sceneId, target)
                  }
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
