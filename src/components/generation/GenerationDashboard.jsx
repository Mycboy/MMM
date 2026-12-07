import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  cancelImageJob,
  checkImageProviderHealth,
  enqueueImageGeneration,
  fetchImageQueue,
  getProjectArtworkData,
  pauseImageQueue,
  recordCompletedJobVersions,
  resolveReferenceImagesForPanel,
  resumeImageQueue,
  retryImageJob,
  saveCustomArtPreset,
  setActivePanelVersion,
  toggleApprovePanelVersion,
  updateGenerationSettings,
} from '../../services/imageGenerationService';
import { getProjectStoryboard } from '../../services/storyboardService';
import { compileCharacterReferencesForStoryboard } from '../../services/storyboardService';
import { buildAnalysisView, getProjectAnalysis } from '../../services/analysisService';
import GenerationSettings from './GenerationSettings';
import GenerationQueue from './GenerationQueue';
import PanelGenerationCard from './PanelGenerationCard';
import ArtworkPreview from './ArtworkPreview';

export default function GenerationDashboard({
  project,
  story,
  initialFocusPanelId = null,
  onOpenCharacterReference,
}) {
  const storyboard = useMemo(
    () => (story ? getProjectStoryboard(project.id, story.storyId) : null),
    [project.id, story],
  );

  const analysisRecord = useMemo(
    () => (story ? getProjectAnalysis(project.id, story.storyId) : null),
    [project.id, story],
  );

  const orderedScenes = useMemo(() => {
    if (!story) return [];
    return buildAnalysisView(analysisRecord, story.chapters, 'all').scenes;
  }, [analysisRecord, story]);

  const plannedScenes = useMemo(
    () =>
      orderedScenes.filter(
        (s) => (storyboard?.scenes?.[s.sceneId]?.panels?.length || 0) > 0,
      ),
    [orderedScenes, storyboard],
  );

  const characterBible = useMemo(
    () => compileCharacterReferencesForStoryboard(project.id),
    [project.id],
  );

  const [artworkData, setArtworkData] = useState(() =>
    getProjectArtworkData(project.id, story?.storyId || '', project.format),
  );
  const [selectedSceneId, setSelectedSceneId] = useState(
    () => plannedScenes[0]?.sceneId || 'all',
  );
  const [selectedPanelIds, setSelectedPanelIds] = useState(() =>
    initialFocusPanelId ? [initialFocusPanelId] : [],
  );

  const [providerHealth, setProviderHealth] = useState({
    checked: false,
    reachable: false,
    configured: false,
    provider: 'none',
    model: null,
    reason: '',
    pricingNote: null,
  });

  const [queueState, setQueueState] = useState({
    projectId: project.id,
    paused: false,
    jobs: [],
  });

  const [error, setError] = useState('');
  const [previewState, setPreviewState] = useState(null);

  const syncCompletedJobs = useCallback(
    (jobs) => {
      const completedJobs = (jobs || []).filter(
        (j) => j.status === 'completed' && j.versions?.length > 0,
      );
      if (completedJobs.length === 0) return;

      let latest = null;
      for (const job of completedJobs) {
        latest = recordCompletedJobVersions(
          project.id,
          story?.storyId || '',
          project.format,
          job,
        );
      }
      if (latest) {
        setArtworkData(latest);
      }
    },
    [project.id, project.format, story?.storyId],
  );

  useEffect(() => {
    let active = true;
    checkImageProviderHealth().then((status) => {
      if (active) setProviderHealth({ checked: true, ...status });
    });

    fetchImageQueue(project.id)
      .then((q) => {
        if (!active) return;
        setQueueState(q);
        syncCompletedJobs(q.jobs);
      })
      .catch(() => {
        // Ignore if backend is offline
      });

    return () => {
      active = false;
    };
  }, [project.id, syncCompletedJobs]);

  const hasActiveJobs = useMemo(
    () =>
      (queueState.jobs || []).some(
        (j) =>
          j.status === 'pending' ||
          j.status === 'queued' ||
          j.status === 'generating',
      ),
    [queueState.jobs],
  );

  useEffect(() => {
    if (!hasActiveJobs) return undefined;

    const timer = setInterval(() => {
      fetchImageQueue(project.id)
        .then((q) => {
          setQueueState(q);
          syncCompletedJobs(q.jobs);
        })
        .catch(() => {});
    }, 1500);

    return () => clearInterval(timer);
  }, [hasActiveJobs, project.id, syncCompletedJobs]);

  const visiblePanels = useMemo(() => {
    const scenesToShow =
      selectedSceneId === 'all'
        ? plannedScenes
        : plannedScenes.filter((s) => s.sceneId === selectedSceneId);

    const panels = [];
    for (const sc of scenesToShow) {
      const scPanels = storyboard?.scenes?.[sc.sceneId]?.panels || [];
      for (let i = 0; i < scPanels.length; i += 1) {
        panels.push({
          ...scPanels[i],
          sceneTitle: sc.sceneTitle,
          previousPanelTransition: i > 0 ? scPanels[i - 1].transitionToNext : '',
        });
      }
    }
    return panels;
  }, [plannedScenes, selectedSceneId, storyboard]);

  const latestJobByPanel = useMemo(() => {
    const map = new Map();
    for (const job of queueState.jobs || []) {
      if (!map.has(job.panelId)) {
        map.set(job.panelId, job);
      }
    }
    return map;
  }, [queueState.jobs]);

  if (!story || plannedScenes.length === 0) {
    return (
      <section className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
        <ImageIcon className="h-7 w-7 text-[#8B5CF6]" />
        <h3 className="mt-4 text-base font-semibold text-[#F5F5F7]">
          No storyboard panels ready for artwork yet
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
          Generate panel plans in the <strong>Storyboard</strong> tab first, then return here to generate Manga or Manhwa artwork.
        </p>
      </section>
    );
  }

  const enqueuePanels = async (panelsToQueue, regenerate = false) => {
    setError('');
    try {
      const settings = artworkData.settings;
      const completedPanelIds = Object.entries(artworkData.panels || {})
        .filter(([, meta]) => (meta?.versions?.length || 0) > 0)
        .map(([panelId]) => panelId);

      const items = [];
      for (const p of panelsToQueue) {
        const refs = settings.useReferenceImages
          ? await resolveReferenceImagesForPanel(p, characterBible)
          : [];
        items.push({
          panel: p,
          previousPanelTransition: p.previousPanelTransition || '',
          referenceImages: refs,
        });
      }

      await enqueueImageGeneration({
        projectId: project.id,
        storyId: story.storyId,
        format: project.format,
        characterBible,
        settings,
        regenerate,
        completedPanelIds,
        items,
      });

      const refreshed = await fetchImageQueue(project.id);
      setQueueState(refreshed);
      syncCompletedJobs(refreshed.jobs);
    } catch (err) {
      setError(err?.message || 'Unable to enqueue image generation.');
    }
  };

  const handleToggleSelectPanel = (panelId) => {
    setSelectedPanelIds((prev) =>
      prev.includes(panelId)
        ? prev.filter((id) => id !== panelId)
        : [...prev, panelId],
    );
  };

  const handleSettingsChange = (nextSettings) => {
    const updated = updateGenerationSettings(
      project.id,
      story.storyId,
      project.format,
      nextSettings,
    );
    setArtworkData(updated);
  };

  const handleSavePreset = (preset) => {
    const updated = saveCustomArtPreset(
      project.id,
      story.storyId,
      project.format,
      preset,
    );
    setArtworkData(updated);
  };

  const generatedCount = visiblePanels.filter(
    (p) => (artworkData.panels?.[p.panelId]?.versions?.length || 0) > 0,
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Batch Controls */}
      <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg font-semibold text-[#F5F5F7]">
                Artwork Generation
              </h3>
              {providerHealth.checked && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${
                    !providerHealth.reachable
                      ? 'border-red-500/30 bg-red-500/10 text-red-300'
                      : providerHealth.configured
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>
                    {!providerHealth.reachable
                      ? 'Backend Offline'
                      : providerHealth.configured
                        ? `${providerHealth.provider} (${providerHealth.model})`
                        : 'Image Provider Not Configured'}
                  </span>
                </span>
              )}
            </div>

            <p className="text-xs text-[#9CA3AF]">
              Showing {visiblePanels.length}{' '}
              {visiblePanels.length === 1 ? 'panel' : 'panels'} ({generatedCount}{' '}
              with artwork) • Dialogue &amp; speech bubbles are omitted for clean artwork.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSceneId}
              onChange={(e) => setSelectedSceneId(e.target.value)}
              aria-label="Filter artwork panels by scene"
              className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-3 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="all">All Planned Scenes ({plannedScenes.length})</option>
              {plannedScenes.map((sc) => (
                <option key={sc.sceneId} value={sc.sceneId}>
                  {sc.sceneTitle}
                </option>
              ))}
            </select>

            {selectedPanelIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  enqueuePanels(
                    visiblePanels.filter((p) =>
                      selectedPanelIds.includes(p.panelId),
                    ),
                    true,
                  )
                }
                disabled={!providerHealth.configured}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-3 text-xs font-medium text-[#F5F5F7] hover:bg-[#8B5CF6]/25 disabled:opacity-45"
              >
                <Layers className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>Generate Selected ({selectedPanelIds.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => enqueuePanels(visiblePanels, false)}
              disabled={!providerHealth.configured || visiblePanels.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#8B5CF6] px-4 text-xs font-medium text-white hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Generate Remaining Panels</span>
            </button>
          </div>
        </div>

        {providerHealth.checked &&
          (!providerHealth.reachable || !providerHealth.configured) && (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
              {!providerHealth.reachable
                ? 'Backend server is not reachable. Start the backend server on port 5000.'
                : `${providerHealth.reason} Set IMAGE_PROVIDER (e.g. "gemini-image" or "openai"), IMAGE_API_KEY, and IMAGE_MODEL (e.g. "gemini-3.1-flash-image" or "gpt-image-1") in backend/.env and restart the backend.`}
            </div>
          )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Art Direction & Generation Settings */}
      <GenerationSettings
        format={project.format}
        settings={artworkData.settings}
        customPresets={artworkData.customPresets}
        pricingNote={providerHealth.pricingNote}
        onChangeSettings={handleSettingsChange}
        onSavePreset={handleSavePreset}
      />

      {/* Live Queue */}
      <GenerationQueue
        queueState={queueState}
        onPauseQueue={async () => setQueueState(await pauseImageQueue(project.id))}
        onResumeQueue={async () => setQueueState(await resumeImageQueue(project.id))}
        onCancelJob={async (jobId) => {
          await cancelImageJob(jobId);
          setQueueState(await fetchImageQueue(project.id));
        }}
        onRetryJob={async (jobId) => {
          await retryImageJob(jobId);
          setQueueState(await fetchImageQueue(project.id));
        }}
      />

      {/* Panel Artwork Cards */}
      <div className="space-y-4">
        {visiblePanels.map((panel) => (
          <PanelGenerationCard
            key={panel.panelId}
            panel={panel}
            panelArtworkMeta={artworkData.panels?.[panel.panelId]}
            characterBible={characterBible}
            activeJob={latestJobByPanel.get(panel.panelId)}
            isProviderConfigured={Boolean(providerHealth.configured)}
            isSelected={selectedPanelIds.includes(panel.panelId)}
            onToggleSelect={handleToggleSelectPanel}
            onGeneratePanel={(p, isRegen) => enqueuePanels([p], isRegen)}
            onSelectActiveVersion={(panelId, versionId) =>
              setArtworkData(
                setActivePanelVersion(
                  project.id,
                  story.storyId,
                  project.format,
                  panelId,
                  versionId,
                ),
              )
            }
            onToggleApproveVersion={(panelId, versionId) =>
              setArtworkData(
                toggleApprovePanelVersion(
                  project.id,
                  story.storyId,
                  project.format,
                  panelId,
                  versionId,
                ),
              )
            }
            onPreviewVersion={(p, version, compareVersion) =>
              setPreviewState({ panel: p, version, compareVersion })
            }
            onOpenCharacterReference={onOpenCharacterReference}
          />
        ))}
      </div>

      {previewState && (
        <ArtworkPreview
          panel={previewState.panel}
          version={previewState.version}
          compareVersion={previewState.compareVersion}
          onClose={() => setPreviewState(null)}
        />
      )}
    </div>
  );
}
