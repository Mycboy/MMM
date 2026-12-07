import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_STORYBOARD_SETTINGS,
  addManualPanelToList,
  combineAdjacentPanelsInList,
  compileCharacterReferencesForStoryboard,
  generateSceneStoryboardRequest,
  getProjectStoryboard,
  regeneratePanelRequest,
  removePanelFromList,
  reorderScenePanels,
  saveProjectStoryboard,
  saveSceneStoryboardToStorage,
  splitPanelInList,
} from '../../services/storyboardService';
import { buildAnalysisView, getProjectAnalysis } from '../../services/analysisService';
import { formatRelativeDate } from '../../services/projectService';
import SceneSelector from './SceneSelector';
import StoryboardEditor from './StoryboardEditor';
import PanelEditor from './PanelEditor';
import DialogueEditor from './DialogueEditor';

export default function StoryboardDashboard({
  project,
  story,
  onOpenCharacterBible,
  onOpenArtworkPanel,
}) {
  const analysisRecord = useMemo(
    () => (story ? getProjectAnalysis(project.id, story.storyId) : null),
    [project.id, story],
  );

  const analysisView = useMemo(
    () =>
      story
        ? buildAnalysisView(analysisRecord, story.chapters, 'all')
        : { scenes: [], events: [], dialogues: [], analyzedChapterCount: 0 },
    [analysisRecord, story],
  );

  const characterBible = useMemo(
    () => compileCharacterReferencesForStoryboard(project.id),
    [project.id],
  );

  const [storyboardRecord, setStoryboardRecord] = useState(() =>
    story ? getProjectStoryboard(project.id, story.storyId) : null,
  );
  const [settings, setSettings] = useState(
    () => storyboardRecord?.settings || DEFAULT_STORYBOARD_SETTINGS,
  );
  const [selectedChapterId, setSelectedChapterId] = useState('all');
  const [selectedSceneIds, setSelectedSceneIds] = useState(() =>
    analysisView.scenes.slice(0, 1).map((s) => s.sceneId),
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingPanelId, setRegeneratingPanelId] = useState(null);
  const [failedSceneIds, setFailedSceneIds] = useState([]);
  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [error, setError] = useState('');
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const [editingPanelContext, setEditingPanelContext] = useState(null);
  const [editingDialogueContext, setEditingDialogueContext] = useState(null);
  const [panelToRemove, setPanelToRemove] = useState(null);

  const visibleScenes = useMemo(() => {
    if (selectedChapterId === 'all') return analysisView.scenes;
    return analysisView.scenes.filter(
      (scene) => scene.chapterId === selectedChapterId,
    );
  }, [analysisView.scenes, selectedChapterId]);

  const totalPlannedPanels = useMemo(() => {
    const scenesMap = storyboardRecord?.scenes || {};
    return Object.values(scenesMap).reduce(
      (sum, sc) => sum + (sc?.panels?.length || 0),
      0,
    );
  }, [storyboardRecord]);

  const unapprovedCharactersCount = useMemo(
    () => characterBible.filter((c) => !c.approved).length,
    [characterBible],
  );

  const generationStatusLabel = useMemo(() => {
    if (isGenerating || regeneratingPanelId) return 'Generating';
    if (failedSceneIds.length > 0) return 'Partial / Retry Needed';
    if (totalPlannedPanels > 0) return 'Planned';
    return 'Not Started';
  }, [
    isGenerating,
    regeneratingPanelId,
    failedSceneIds.length,
    totalPlannedPanels,
  ]);

  if (!story) {
    return (
      <section className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
        <Layers className="h-7 w-7 text-[#8B5CF6]" />
        <h3 className="mt-4 text-base font-semibold text-[#F5F5F7]">
          Import a story first
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
          Upload a novel or manuscript and run Story Analysis in the Story &amp; Analysis tab before creating your storyboard.
        </p>
      </section>
    );
  }

  const handleToggleScene = (sceneId) => {
    setSelectedSceneIds((prev) =>
      prev.includes(sceneId)
        ? prev.filter((id) => id !== sceneId)
        : [...prev, sceneId],
    );
  };

  const generateScenesQueue = async (scenesQueue) => {
    if (isGenerating || scenesQueue.length === 0) return;

    setError('');
    setSaveNotice('');
    setFailedSceneIds([]);
    setIsGenerating(true);
    setProgressPercent(5);

    const latestBible = compileCharacterReferencesForStoryboard(project.id);
    const failed = [];

    for (let i = 0; i < scenesQueue.length; i += 1) {
      const scene = scenesQueue[i];
      const chapter = story.chapters.find((c) => c.id === scene.chapterId);
      if (!chapter) continue;

      setProgressText(
        `Planning panels for scene ${i + 1} of ${scenesQueue.length}: "${scene.sceneTitle}"...`,
      );

      const chAnalysis = analysisRecord?.chapters?.[chapter.id];
      const sceneEvents = (chAnalysis?.events || []).filter((ev) =>
        (scene.events || []).some((se) =>
          se.toLowerCase().includes(ev.description?.toLowerCase().slice(0, 20) || ''),
        ),
      );
      const sceneDialogues = (chAnalysis?.dialogues || []).filter(
        (d) => d.sceneId === scene.sceneId,
      );

      try {
        const sceneStoryboard = await generateSceneStoryboardRequest({
          projectId: project.id,
          storyId: story.storyId,
          format: project.format,
          chapter,
          scene,
          sceneEvents:
            sceneEvents.length > 0 ? sceneEvents : chAnalysis?.events || [],
          sceneDialogues,
          characterBible: latestBible,
          settings,
        });

        const savedRecord = saveSceneStoryboardToStorage({
          projectId: project.id,
          storyId: story.storyId,
          format: project.format,
          settings,
          sceneStoryboard,
        });
        setStoryboardRecord(savedRecord);
        setHasUnsavedEdits(false);
      } catch (err) {
        // Preserve any previous valid storyboard for this scene on failure!
        failed.push(scene.sceneId);
        setError(
          err?.message ||
            `Failed to generate storyboard for "${scene.sceneTitle}". Previous valid panels were preserved.`,
        );
      }

      setProgressPercent(Math.round(((i + 1) / scenesQueue.length) * 100));
    }

    setFailedSceneIds(failed);
    setProgressText(
      failed.length === 0
        ? `Generated storyboard for ${scenesQueue.length} ${
            scenesQueue.length === 1 ? 'scene' : 'scenes'
          }.`
        : `Completed with ${failed.length} failed ${
            failed.length === 1 ? 'scene' : 'scenes'
          }. Previous valid storyboards remain intact.`,
    );
    setIsGenerating(false);
  };

  const handleGenerateSelected = () => {
    const selectedSet = new Set(selectedSceneIds);
    const queue = analysisView.scenes.filter((s) => selectedSet.has(s.sceneId));
    generateScenesQueue(queue);
  };

  const mutateScenePanels = (sceneId, panelUpdater, extraSceneMeta = {}) => {
    setStoryboardRecord((prev) => {
      const base = prev || {
        version: 1,
        projectId: project.id,
        storyId: story.storyId,
        format: project.format,
        settings,
        scenes: {},
      };

      const existingScene = base.scenes[sceneId] || {
        sceneId,
        chapterId: extraSceneMeta.chapterId || '',
        chapterTitle: extraSceneMeta.chapterTitle || '',
        sceneTitle: extraSceneMeta.sceneTitle || '',
        format: project.format,
        generationStatus: 'completed',
        omissionsNote: 'None',
        panels: [],
      };

      const nextPanels = panelUpdater(existingScene.panels || []);

      return {
        ...base,
        settings,
        scenes: {
          ...base.scenes,
          [sceneId]: {
            ...existingScene,
            panels: nextPanels,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    setHasUnsavedEdits(true);
    setSaveNotice('');
  };

  const handleSaveStoryboard = () => {
    if (!storyboardRecord) return;
    setError('');
    try {
      const saved = saveProjectStoryboard({
        ...storyboardRecord,
        settings,
      });
      setStoryboardRecord(saved);
      setHasUnsavedEdits(false);
      setSaveNotice('Storyboard saved to localStorage.');
    } catch (err) {
      setError(err?.message || 'Failed to save storyboard.');
    }
  };

  const handleMovePanel = (sceneId, fromIdx, toIdx) => {
    mutateScenePanels(sceneId, (panels) =>
      reorderScenePanels(panels, fromIdx, toIdx),
    );
  };

  const handleSaveEditedPanel = (panelId, updates) => {
    if (!editingPanelContext) return;
    mutateScenePanels(editingPanelContext.sceneId, (panels) =>
      panels.map((p) => (p.panelId === panelId ? { ...p, ...updates } : p)),
    );
  };

  const handleSaveEditedDialogue = (panelId, updates) => {
    if (!editingDialogueContext) return;
    mutateScenePanels(editingDialogueContext.sceneId, (panels) =>
      panels.map((p) => (p.panelId === panelId ? { ...p, ...updates } : p)),
    );
  };

  const handleSplitPanel = (sceneId, panelId) => {
    mutateScenePanels(sceneId, (panels) => splitPanelInList(panels, panelId));
  };

  const handleCombinePanels = (sceneId, firstPanelId) => {
    mutateScenePanels(sceneId, (panels) =>
      combineAdjacentPanelsInList(panels, firstPanelId),
    );
  };

  const handleAddPanel = (scene) => {
    mutateScenePanels(
      scene.sceneId,
      (panels) =>
        addManualPanelToList(panels, {
          sceneId: scene.sceneId,
          chapterId: scene.chapterId,
          sourcePassage: scene.sourcePassage,
          sourceReference: `${scene.chapterTitle} • ${scene.sceneTitle}`,
        }),
      scene,
    );
  };

  const handleConfirmRemovePanel = () => {
    if (!panelToRemove) return;
    mutateScenePanels(panelToRemove.sceneId, (panels) =>
      removePanelFromList(panels, panelToRemove.panel.panelId),
    );
    setPanelToRemove(null);
  };

  const handleRegenerateSinglePanel = async (scene, targetPanel) => {
    if (isGenerating || regeneratingPanelId) return;
    const chapter = story.chapters.find((c) => c.id === scene.chapterId);
    if (!chapter) return;

    setError('');
    setSaveNotice('');
    setRegeneratingPanelId(targetPanel.panelId);

    try {
      const latestBible = compileCharacterReferencesForStoryboard(project.id);
      const { panel: updatedPanel } = await regeneratePanelRequest({
        projectId: project.id,
        storyId: story.storyId,
        format: project.format,
        chapter,
        scene,
        characterBible: latestBible,
        settings,
        targetPanel,
      });

      const currentScene = storyboardRecord?.scenes?.[scene.sceneId];
      const nextPanels = (currentScene?.panels || []).map((p) =>
        p.panelId === targetPanel.panelId ? updatedPanel : p,
      );

      const saved = saveSceneStoryboardToStorage({
        projectId: project.id,
        storyId: story.storyId,
        format: project.format,
        settings,
        sceneStoryboard: {
          ...(currentScene || {
            sceneId: scene.sceneId,
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            sceneTitle: scene.sceneTitle,
            format: project.format,
            generationStatus: 'completed',
          }),
          panels: nextPanels,
        },
      });
      setStoryboardRecord(saved);
      setHasUnsavedEdits(false);
      setSaveNotice(`Regenerated Panel #${targetPanel.sequenceNumber}.`);
    } catch (err) {
      // Preserve existing panel if regeneration fails
      setError(
        err?.message ||
          `Failed to regenerate Panel #${targetPanel.sequenceNumber}. Existing panel content was preserved.`,
      );
    } finally {
      setRegeneratingPanelId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Overview & Save Header */}
      <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg font-semibold text-[#F5F5F7]">
                Storyboard &amp; Panel Planning
              </h3>
              <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 text-[11px] font-medium uppercase text-[#C4B5FD]">
                {project.format === 'manhwa'
                  ? 'Manhwa (Vertical Scroll • Color)'
                  : 'Manga (Right-to-Left • B&W)'}
              </span>
              <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
                {generationStatusLabel}
              </span>
              {hasUnsavedEdits && (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                  Unsaved edits
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#9CA3AF]">
              <span>
                Chapters: <strong className="text-[#F5F5F7]">{story.chapters.length}</strong>
              </span>
              <span>
                Analyzed Scenes:{' '}
                <strong className="text-[#F5F5F7]">{analysisView.scenes.length}</strong>
              </span>
              <span>
                Planned Panels:{' '}
                <strong className="text-[#F5F5F7]">{totalPlannedPanels}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {storyboardRecord?.updatedAt
                    ? `Updated ${formatRelativeDate(storyboardRecord.updatedAt)}`
                    : 'Not saved yet'}
                </span>
              </span>
            </div>
          </div>

          {storyboardRecord && (
            <button
              type="button"
              onClick={handleSaveStoryboard}
              disabled={!hasUnsavedEdits}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#8B5CF6] px-4 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Storyboard</span>
            </button>
          )}
        </div>
      </section>

      {/* Character Approval Warning (non-blocking) */}
      {unapprovedCharactersCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              {unapprovedCharactersCount}{' '}
              {unapprovedCharactersCount === 1
                ? 'character profile in the Character Bible is'
                : 'character profiles in the Character Bible are'}{' '}
              not yet approved. Unapproved characters are flagged on panels below.
            </span>
          </div>
          {onOpenCharacterBible && (
            <button
              type="button"
              onClick={onOpenCharacterBible}
              className="rounded border border-amber-500/40 bg-[#11141B] px-3 py-1 text-[11px] font-medium text-amber-200 hover:bg-[#171B24]"
            >
              Review Character Bible
            </button>
          )}
        </div>
      )}

      {/* AI Generation Controls */}
      <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#8B5CF6]" />
          <h4 className="text-sm font-semibold text-[#F5F5F7]">
            AI Storyboard Generation Controls
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Storyboard Detail
            </label>
            <select
              value={settings.detail}
              onChange={(e) => {
                setSettings((s) => ({ ...s, detail: e.target.value }));
                setHasUnsavedEdits(true);
              }}
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="concise">Concise</option>
              <option value="balanced">Balanced</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Panel Density
            </label>
            <select
              value={settings.density}
              onChange={(e) => {
                setSettings((s) => ({ ...s, density: e.target.value }));
                setHasUnsavedEdits(true);
              }}
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="low">Low (fewer, wider beats)</option>
              <option value="medium">Medium (standard pacing)</option>
              <option value="high">High (granular breakdown)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Visual Emphasis
            </label>
            <select
              value={settings.emphasis}
              onChange={(e) => {
                setSettings((s) => ({ ...s, emphasis: e.target.value }));
                setHasUnsavedEdits(true);
              }}
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="balanced">Balanced</option>
              <option value="action-focused">Action-Focused</option>
              <option value="emotion-focused">Emotion-Focused</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Dialogue Handling
            </label>
            <select
              value={settings.dialogueHandling}
              onChange={(e) => {
                setSettings((s) => ({ ...s, dialogueHandling: e.target.value }));
                setHasUnsavedEdits(true);
              }}
              className="h-9 w-full rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="preserve-all">Preserve all dialogue</option>
              <option value="prioritize-important">
                Prioritize important dialogue
              </option>
            </select>
          </div>
        </div>

        <p className="text-[11px] text-[#9CA3AF]">
          Note: Panel density and dialogue settings influence adaptation framing and pacing only—they never authorize changing the story&apos;s plot or meaning. Format ({project.format}) is inherited from project settings.
        </p>
      </section>

      {/* Progress & Errors */}
      {(isGenerating || progressPercent > 0 || saveNotice) && (
        <div className="rounded-md border border-[#292E39] bg-[#171B24] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-[#F5F5F7]">
              {isGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{saveNotice || progressText}</span>
            </span>
            {progressPercent > 0 && (
              <span className="text-[#9CA3AF]">{progressPercent}%</span>
            )}
          </div>
          {(isGenerating || progressPercent > 0) && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#11141B]">
              <div
                className="h-full rounded-full bg-[#8B5CF6] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-500/40 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Scene Selection */}
      <SceneSelector
        chapters={story.chapters}
        selectedChapterId={selectedChapterId}
        onSelectChapter={setSelectedChapterId}
        scenes={visibleScenes}
        selectedSceneIds={selectedSceneIds}
        onToggleScene={handleToggleScene}
        onSelectAllScenes={() =>
          setSelectedSceneIds(visibleScenes.map((s) => s.sceneId))
        }
        onClearSelectedScenes={() => setSelectedSceneIds([])}
        sceneStoryboards={storyboardRecord?.scenes || {}}
        failedSceneIds={failedSceneIds}
        isGenerating={isGenerating}
        onGenerateSelected={handleGenerateSelected}
        onRegenerateScene={(scene) => generateScenesQueue([scene])}
      />

      {/* Planned Panels Editor */}
      <StoryboardEditor
        format={project.format}
        orderedScenes={visibleScenes}
        sceneStoryboards={storyboardRecord?.scenes || {}}
        characterBible={characterBible}
        regeneratingPanelId={regeneratingPanelId}
        isGenerating={isGenerating}
        onAddPanel={handleAddPanel}
        onRegenerateScene={(scene) => generateScenesQueue([scene])}
        onMovePanel={handleMovePanel}
        onEditPanel={(sceneId, panel) =>
          setEditingPanelContext({ sceneId, panel })
        }
        onEditDialogue={(sceneId, panel) =>
          setEditingDialogueContext({ sceneId, panel })
        }
        onSplitPanel={handleSplitPanel}
        onCombineWithNext={handleCombinePanels}
        onRegeneratePanel={handleRegenerateSinglePanel}
        onGenerateArtwork={onOpenArtworkPanel}
        onRemovePanel={(sceneId, panel) =>
          setPanelToRemove({ sceneId, panel })
        }
      />

      {editingPanelContext && (
        <PanelEditor
          panel={editingPanelContext.panel}
          onClose={() => setEditingPanelContext(null)}
          onSave={handleSaveEditedPanel}
        />
      )}

      {editingDialogueContext && (
        <DialogueEditor
          panel={editingDialogueContext.panel}
          characterBible={characterBible}
          onClose={() => setEditingDialogueContext(null)}
          onSave={handleSaveEditedDialogue}
        />
      )}

      {panelToRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-panel-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setPanelToRemove(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-lg border border-[#292E39] bg-[#171B24] p-5 shadow-2xl space-y-4">
            <h4
              id="remove-panel-title"
              className="text-base font-semibold text-[#F5F5F7]"
            >
              Remove Panel #{panelToRemove.panel.sequenceNumber}?
            </h4>
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              This removes the planned panel from the storyboard. Your original uploaded manuscript remains unchanged.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPanelToRemove(null)}
                className="rounded-md border border-[#292E39] px-3.5 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#F5F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemovePanel}
                className="rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
              >
                Remove Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
