import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Columns2,
  Crown,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  getMissingCharacterVisualDetails,
} from '../../services/characterBibleService';
import {
  cancelImageJob,
  checkImageProviderHealth,
  enqueueCharacterReferenceGeneration,
  fetchImageQueue,
  getProjectArtworkData,
  loadReferenceImageBase64,
  resolveGeneratedImageUrl,
  retryImageJob,
} from '../../services/imageGenerationService';

const SHEET_VIEWS = [
  {
    viewType: 'front_view',
    label: 'Front View',
    description: 'Neutral standing full-body front turnaround.',
  },
  {
    viewType: 'side_view',
    label: 'Side View',
    description: 'Neutral standing full-body side profile.',
  },
  {
    viewType: 'back_view',
    label: 'Back View',
    description: 'Neutral standing full-body rear silhouette & hair.',
  },
  {
    viewType: 'expression_sheet',
    label: 'Facial Expression Sheet',
    description: 'Consistent emotions (neutral, happy, angry, sad, surprised).',
  },
  {
    viewType: 'outfit_reference',
    label: 'Outfit Reference Sheet',
    description: 'Default clothing layers, footwear, and accessories.',
  },
];

const VIEW_LABELS = {
  initial_design: 'Initial Design',
  front_view: 'Front View',
  side_view: 'Side View',
  back_view: 'Back View',
  expression_sheet: 'Facial Expression Sheet',
  outfit_reference: 'Outfit Reference Sheet',
};

const QUALITY_OPTIONS = [
  { value: '512', label: 'Fast Draft (512)' },
  { value: '1K', label: 'Standard (1K)' },
  { value: '2K', label: 'High Detail (2K)' },
];

function buildCharacterRefPayload(character) {
  const f = character?.fields || {};
  const str = (key, fallback = 'Not established') => {
    const val = f[key]?.value;
    return typeof val === 'string' && val.trim() ? val : fallback;
  };
  const arr = (key) => (Array.isArray(f[key]?.value) ? f[key].value : []);

  return {
    characterId: character.id,
    canonicalName: character.canonicalName || str('canonicalName', 'Character'),
    aliases: arr('aliases'),
    gender: str('gender'),
    age: str('age'),
    roleInStory: str('roleInStory'),
    faceShape: str('faceShape'),
    skinTone: str('skinTone'),
    eyeShapeAndColor: str('eyeShapeAndColor'),
    hairColor: str('hairColor'),
    hairLengthAndStyle: str('hairLengthAndStyle'),
    bodyTypeAndHeight: str('bodyTypeAndHeight'),
    distinctiveFeatures: arr('distinctiveFeatures'),
    scarsMarksAccessories: arr('scarsMarksAccessories'),
    defaultOutfit: str('defaultOutfit'),
    upperBodyClothing: str('upperBodyClothing'),
    lowerBodyClothing: str('lowerBodyClothing'),
    footwear: str('footwear'),
    accessories: arr('accessories'),
    personalityTraits: arr('personalityTraits'),
  };
}

export default function CharacterReferenceStudio({
  projectId,
  storyId,
  format = 'Manga',
  character,
  onVersionsRecorded,
  onApproveVersion,
  onRejectVersion,
  onSetPrimaryImage,
  onJumpToProfileTab,
}) {
  const artworkConfig = useMemo(
    () => getProjectArtworkData(projectId, storyId || '', format),
    [projectId, storyId, format],
  );

  const [quality, setQuality] = useState(
    () => artworkConfig?.settings?.quality || '1K',
  );
  const [providerHealth, setProviderHealth] = useState({
    checked: false,
    reachable: false,
    configured: false,
    provider: 'none',
    model: null,
    reason: '',
  });
  const [queueJobs, setQueueJobs] = useState([]);
  const [activeFilterView, setActiveFilterView] = useState('all');
  const [submittingView, setSubmittingView] = useState(null);
  const [pendingConfirmRequest, setPendingConfirmRequest] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [previewVersion, setPreviewVersion] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const recordedVersionIdsRef = useRef(new Set());

  const missingDetails = useMemo(
    () => getMissingCharacterVisualDetails(character),
    [character],
  );

  const designVersions = useMemo(
    () => (Array.isArray(character?.designVersions) ? character.designVersions : []),
    [character],
  );

  // Sync already-saved version IDs into the deduplication set
  useEffect(() => {
    for (const v of designVersions) {
      if (v?.versionId) recordedVersionIdsRef.current.add(v.versionId);
    }
  }, [designVersions]);

  const approvedBaseVersion = useMemo(() => {
    if (!designVersions.length) return null;
    if (character?.approvedDesignId) {
      const explicit = designVersions.find(
        (v) =>
          v.versionId === character.approvedDesignId &&
          v.viewType === 'initial_design' &&
          v.status === 'approved',
      );
      if (explicit) return explicit;
    }
    return (
      designVersions.find(
        (v) => v.viewType === 'initial_design' && v.status === 'approved',
      ) || null
    );
  }, [character, designVersions]);

  const primaryImageId = useMemo(() => {
    const primary = (character?.referenceImages || []).find(
      (img) => img.isPrimary && img.approved !== false,
    );
    return primary?.imageId || null;
  }, [character]);

  const characterJobs = useMemo(
    () =>
      queueJobs.filter(
        (j) =>
          j.jobType === 'character-reference' && j.characterId === character?.id,
      ),
    [queueJobs, character],
  );

  const hasActiveJobs = useMemo(
    () =>
      characterJobs.some(
        (j) => j.status === 'queued' || j.status === 'generating',
      ),
    [characterJobs],
  );

  const characterId = character?.id || null;

  const pollQueue = useCallback(async () => {
    if (!projectId || !characterId) return;
    try {
      const queue = await fetchImageQueue(projectId);
      const jobs = Array.isArray(queue.jobs) ? queue.jobs : [];
      setQueueJobs(jobs);

      const completedCharJobs = jobs.filter(
        (j) =>
          j.jobType === 'character-reference' &&
          j.characterId === characterId &&
          j.status === 'completed' &&
          Array.isArray(j.versions) &&
          j.versions.length > 0,
      );

      const newVersions = [];
      for (const job of completedCharJobs) {
        for (const ver of job.versions) {
          if (ver?.versionId && !recordedVersionIdsRef.current.has(ver.versionId)) {
            recordedVersionIdsRef.current.add(ver.versionId);
            newVersions.push(ver);
          }
        }
      }

      if (newVersions.length > 0 && onVersionsRecorded) {
        onVersionsRecorded(newVersions);
      }
    } catch {
      // Backend offline errors are reflected in providerHealth
    }
  }, [projectId, characterId, onVersionsRecorded]);

  useEffect(() => {
    let active = true;
    checkImageProviderHealth().then((health) => {
      if (active) {
        setProviderHealth({ checked: true, ...health });
      }
    });
    if (projectId && characterId) {
      fetchImageQueue(projectId)
        .then((queue) => {
          if (!active) return;
          const jobs = Array.isArray(queue.jobs) ? queue.jobs : [];
          setQueueJobs(jobs);

          const completedCharJobs = jobs.filter(
            (j) =>
              j.jobType === 'character-reference' &&
              j.characterId === characterId &&
              j.status === 'completed' &&
              Array.isArray(j.versions) &&
              j.versions.length > 0,
          );
          const newVersions = [];
          for (const job of completedCharJobs) {
            for (const ver of job.versions) {
              if (
                ver?.versionId &&
                !recordedVersionIdsRef.current.has(ver.versionId)
              ) {
                recordedVersionIdsRef.current.add(ver.versionId);
                newVersions.push(ver);
              }
            }
          }
          if (newVersions.length > 0 && onVersionsRecorded) {
            onVersionsRecorded(newVersions);
          }
        })
        .catch(() => {
          // Handled via providerHealth banner
        });
    }
    return () => {
      active = false;
    };
  }, [projectId, characterId, onVersionsRecorded]);

  useEffect(() => {
    if (!hasActiveJobs && !submittingView) return undefined;
    const interval = setInterval(() => {
      pollQueue();
    }, 2500);
    return () => clearInterval(interval);
  }, [hasActiveJobs, submittingView, pollQueue]);

  const numberedVersions = useMemo(() => {
    const byViewAsc = {};
    const chronological = [...designVersions].sort(
      (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
    );
    const versionNumById = new Map();
    for (const v of chronological) {
      const vt = v.viewType || 'initial_design';
      byViewAsc[vt] = (byViewAsc[vt] || 0) + 1;
      versionNumById.set(v.versionId, byViewAsc[vt]);
    }
    return designVersions.map((v) => ({
      ...v,
      versionNumber: versionNumById.get(v.versionId) || 1,
    }));
  }, [designVersions]);

  const filteredVersions = useMemo(() => {
    if (activeFilterView === 'all') return numberedVersions;
    return numberedVersions.filter((v) => v.viewType === activeFilterView);
  }, [numberedVersions, activeFilterView]);

  const runGenerateRequest = async (viewType) => {
    if (!character) return;
    setErrorMessage('');
    setSubmittingView(viewType);
    setPendingConfirmRequest(null);

    try {
      let approvedBaseReference;
      if (viewType !== 'initial_design') {
        if (!approvedBaseVersion) {
          throw new Error(
            'Please generate and approve an Initial Character Design first.',
          );
        }
        const loaded = await loadReferenceImageBase64(approvedBaseVersion);
        if (!loaded?.base64Data) {
          throw new Error(
            'Could not load the approved Initial Design image from the server. Ensure the backend is running and the image still exists.',
          );
        }
        approvedBaseReference = {
          imageId: approvedBaseVersion.imageId,
          label: approvedBaseVersion.label || 'Initial Design',
          mimeType: loaded.mimeType || 'image/png',
          base64Data: loaded.base64Data,
        };
      }

      const characterPayload = buildCharacterRefPayload(character);
      const normalizedFormat =
        String(artworkConfig?.format || format || 'manga').toLowerCase() ===
        'manhwa'
          ? 'manhwa'
          : 'manga';

      const aspectRatio =
        viewType === 'expression_sheet' || viewType === 'initial_design'
          ? '1:1'
          : '3:4';

      await enqueueCharacterReferenceGeneration({
        projectId,
        storyId: storyId || '',
        format: normalizedFormat,
        character: characterPayload,
        viewType,
        artDirection: artworkConfig?.settings?.artDirection || undefined,
        settings: {
          aspectRatio,
          quality,
        },
        approvedBaseReference,
      });

      await pollQueue();
    } catch (err) {
      setErrorMessage(
        err?.message || 'Failed to enqueue character reference generation.',
      );
    } finally {
      setSubmittingView(null);
    }
  };

  const handleRequestGenerate = (viewType) => {
    setErrorMessage('');
    if (missingDetails.length > 0 && viewType === 'initial_design') {
      setPendingConfirmRequest({ viewType });
      return;
    }
    runGenerateRequest(viewType);
  };

  const toggleCompareSelection = (versionId) => {
    setCompareIds((prev) => {
      if (prev.includes(versionId)) {
        return prev.filter((id) => id !== versionId);
      }
      if (prev.length >= 2) {
        return [prev[1], versionId];
      }
      return [...prev, versionId];
    });
  };

  const compareVersions = useMemo(
    () =>
      compareIds
        .map((id) => numberedVersions.find((v) => v.versionId === id))
        .filter(Boolean),
    [compareIds, numberedVersions],
  );

  const isJobBusyForView = (viewType) =>
    submittingView === viewType ||
    characterJobs.some(
      (j) =>
        j.viewType === viewType &&
        (j.status === 'queued' || j.status === 'generating'),
    );

  const failedCharacterJobs = characterJobs.filter((j) => j.status === 'failed');

  if (!character) return null;

  return (
    <div className="space-y-6 rounded-lg border border-[#8B5CF6]/30 bg-[#171B24] p-5">
      {/* Studio Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#292E39] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
            <h3 className="text-sm font-semibold text-[#F5F5F7]">
              AI Character Reference Sheet Studio
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Generate an initial visual character concept grounded strictly in your
            approved Character Bible, then approve it to unlock individual
            turnaround and sheet views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] text-[#9CA3AF]">
            Quality:
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="ml-1.5 rounded border border-[#292E39] bg-[#11141B] px-2 py-1 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              {QUALITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {compareVersions.length === 2 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:bg-[#8B5CF6]/25"
            >
              <Columns2 className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Compare Selected (2)</span>
            </button>
          )}
        </div>
      </div>

      {/* Provider Status Banner */}
      {providerHealth.checked && !providerHealth.reachable && (
        <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <div>
            Backend server is unreachable. Start the backend server to generate AI
            character reference sheets.
          </div>
        </div>
      )}

      {providerHealth.reachable && !providerHealth.configured && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            {providerHealth.reason ||
              'Image generation provider is not configured in backend/.env.'}
          </div>
        </div>
      )}

      {providerHealth.reachable && providerHealth.configured && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-2 text-[11px] text-[#9CA3AF]">
          <span>
            Provider:{' '}
            <strong className="text-[#F5F5F7]">{providerHealth.provider}</strong>{' '}
            • Model:{' '}
            <strong className="text-[#F5F5F7]">{providerHealth.model}</strong> •
            Style:{' '}
            <strong className="text-[#F5F5F7]">
              {artworkConfig?.settings?.artDirection?.presetName ||
                artworkConfig?.settings?.artDirection?.artStyle ||
                format}
            </strong>
          </span>
          <span className="text-[#9CA3AF]">
            {approvedBaseVersion
              ? `Approved Initial Design locked (${approvedBaseVersion.fileName})`
              : 'Step 1: Generate & approve an Initial Design first'}
          </span>
        </div>
      )}

      {/* Consistency Disclaimer */}
      <div className="flex items-start gap-2 rounded-md border border-[#292E39] bg-[#11141B]/70 p-3 text-[11px] text-[#9CA3AF]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
        <span>
          <strong className="text-[#F5F5F7]">Design Consistency Notice:</strong> AI
          image generation cannot guarantee 100% pixel-identical consistency across
          views. Always inspect generated sheets, compare versions, and reject or
          regenerate any sheet that drifts from your approved character design.
        </span>
      </div>

      {/* Missing Visual Details Warning & Confirmation */}
      {missingDetails.length > 0 && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="flex-1 space-y-2">
              <p className="font-medium text-amber-200">
                Missing visual details in Character Bible ({missingDetails.length})
              </p>
              <p className="text-[11px] text-amber-100/90">
                The following visual attributes are currently marked &ldquo;Not
                established&rdquo;:{' '}
                <strong>
                  {missingDetails.map((d) => d.label).join(', ')}
                </strong>
                . PanelForge will avoid inventing details that contradict your
                story, but visual consistency improves when you establish key traits
                first.
              </p>
              {onJumpToProfileTab && (
                <button
                  type="button"
                  onClick={onJumpToProfileTab}
                  className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25"
                >
                  Edit Physical &amp; Clothing Details First
                </button>
              )}
            </div>
          </div>

          {pendingConfirmRequest && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/25 pt-3">
              <span className="text-[11px] font-medium text-amber-200">
                Confirm generation with these unestablished visual attributes?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingConfirmRequest(null)}
                  className="rounded border border-[#292E39] bg-[#11141B] px-2.5 py-1 text-[11px] text-[#9CA3AF] hover:text-[#F5F5F7]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runGenerateRequest(pendingConfirmRequest.viewType)
                  }
                  className="rounded bg-amber-500 px-3 py-1 text-[11px] font-semibold text-black hover:bg-amber-400"
                >
                  Confirm &amp; Generate Design
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Real Error Alert */}
      {errorMessage && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="text-red-300 hover:text-white"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active / Failed Queue Jobs */}
      {(hasActiveJobs || failedCharacterJobs.length > 0) && (
        <div className="space-y-2 rounded-md border border-[#292E39] bg-[#11141B] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Character Reference Queue
          </p>
          {characterJobs
            .filter((j) => j.status !== 'completed')
            .slice(0, 5)
            .map((job) => (
              <div
                key={job.jobId}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#292E39] bg-[#171B24] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  {(job.status === 'queued' || job.status === 'generating') && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
                  )}
                  {job.status === 'failed' && (
                    <XCircle className="h-3.5 w-3.5 text-red-400" />
                  )}
                  <span className="font-medium text-[#F5F5F7]">
                    {VIEW_LABELS[job.viewType] || job.viewType}
                  </span>
                  <span className="rounded bg-[#11141B] px-1.5 py-0.5 text-[10px] capitalize text-[#9CA3AF]">
                    {job.status}
                  </span>
                  {job.error && (
                    <span className="text-[11px] text-red-300">{job.error}</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {job.status === 'queued' && (
                    <button
                      type="button"
                      onClick={() => cancelImageJob(job.jobId).then(pollQueue)}
                      className="rounded border border-[#292E39] px-2 py-0.5 text-[11px] text-[#9CA3AF] hover:text-[#F5F5F7]"
                    >
                      Cancel
                    </button>
                  )}
                  {job.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => retryImageJob(job.jobId).then(pollQueue)}
                      className="rounded border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-2 py-0.5 text-[11px] text-[#F5F5F7] hover:bg-[#8B5CF6]/25"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Step 1: Initial Character Design */}
      <div className="rounded-md border border-[#292E39] bg-[#11141B] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#8B5CF6]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
                Step 1
              </span>
              <h4 className="text-sm font-semibold text-[#F5F5F7]">
                Initial Character Concept Design
              </h4>
            </div>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Creates the baseline visual identity from Character Bible details
              and project art direction. Approve a version to unlock reference
              sheets below.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleRequestGenerate('initial_design')}
            disabled={
              isJobBusyForView('initial_design') || !providerHealth.configured
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isJobBusyForView('initial_design') ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : designVersions.some((v) => v.viewType === 'initial_design') ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isJobBusyForView('initial_design')
                ? 'Generating Design...'
                : designVersions.some((v) => v.viewType === 'initial_design')
                  ? 'Regenerate Character Design'
                  : 'Generate Character Design'}
            </span>
          </button>
        </div>
      </div>

      {/* Step 2: Individual Reference Sheet Generators */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#292E39] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Step 2
            </span>
            <h4 className="text-sm font-semibold text-[#F5F5F7]">
              Individual Reference Sheets
            </h4>
          </div>
          {!approvedBaseVersion && (
            <span className="text-[11px] text-amber-300">
              Approve an Initial Character Design above to unlock individual sheet
              generation.
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHEET_VIEWS.map((sheet) => {
            const busy = isJobBusyForView(sheet.viewType);
            const existingCount = designVersions.filter(
              (v) => v.viewType === sheet.viewType,
            ).length;
            const approvedCount = designVersions.filter(
              (v) => v.viewType === sheet.viewType && v.status === 'approved',
            ).length;

            return (
              <div
                key={sheet.viewType}
                className="flex flex-col justify-between gap-3 rounded-md border border-[#292E39] bg-[#11141B] p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F5F5F7]">
                      {sheet.label}
                    </span>
                    {approvedCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Approved
                      </span>
                    ) : existingCount > 0 ? (
                      <span className="rounded border border-[#292E39] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                        {existingCount} draft
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#9CA3AF]">
                    {sheet.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRequestGenerate(sheet.viewType)}
                  disabled={
                    !approvedBaseVersion || !providerHealth.configured || busy
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:bg-[#8B5CF6]/25 disabled:cursor-not-allowed disabled:border-[#292E39] disabled:bg-[#171B24] disabled:text-[#6B7280]"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : existingCount > 0 ? (
                    <RefreshCw className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {busy
                      ? 'Generating...'
                      : existingCount > 0
                        ? `Regenerate ${sheet.label}`
                        : `Generate ${sheet.label}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Generated Versions Gallery & Approval History */}
      <div className="space-y-3 border-t border-[#292E39] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Generated Design Versions ({designVersions.length})
          </h4>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'initial_design', label: 'Initial' },
              ...SHEET_VIEWS.map((s) => ({
                id: s.viewType,
                label: s.label.replace(' Sheet', ''),
              })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilterView(tab.id)}
                className={`rounded px-2 py-1 text-[11px] transition-colors ${
                  activeFilterView === tab.id
                    ? 'bg-[#8B5CF6] text-white'
                    : 'border border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:text-[#F5F5F7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredVersions.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#292E39] bg-[#11141B] p-6 text-center text-xs text-[#9CA3AF]">
            No AI character designs generated yet for this filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVersions.map((ver) => {
              const imageUrl = resolveGeneratedImageUrl(ver.imageUrl);
              const isApproved = ver.status === 'approved';
              const isRejected = ver.status === 'rejected';
              const isPrimary = primaryImageId === ver.imageId;
              const isSelectedCompare = compareIds.includes(ver.versionId);

              return (
                <div
                  key={ver.versionId}
                  className={`flex flex-col overflow-hidden rounded-lg border bg-[#11141B] ${
                    isPrimary
                      ? 'border-[#8B5CF6]'
                      : isApproved
                        ? 'border-emerald-500/40'
                        : isRejected
                          ? 'border-red-500/30 opacity-75'
                          : 'border-[#292E39]'
                  }`}
                >
                  <div className="relative flex h-56 items-center justify-center bg-[#0D0F14]">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={`${character.canonicalName} ${ver.label} v${ver.versionNumber}`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-[#9CA3AF]">
                        Image unavailable
                      </span>
                    )}

                    <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                      <span className="rounded bg-[#0D0F14]/85 px-2 py-0.5 text-[10px] font-semibold text-[#F5F5F7]">
                        {ver.label || VIEW_LABELS[ver.viewType]} v{ver.versionNumber}
                      </span>
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          <Check className="h-2.5 w-2.5" />
                          Approved
                        </span>
                      )}
                      {isRejected && (
                        <span className="rounded bg-red-600/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          Rejected
                        </span>
                      )}
                      {isPrimary && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#8B5CF6] px-1.5 py-0.5 text-[10px] font-medium text-white">
                          <Crown className="h-2.5 w-2.5" />
                          Primary
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewVersion(ver)}
                      title="Preview full resolution"
                      className="absolute right-2 top-2 rounded bg-[#0D0F14]/85 p-1.5 text-[#F5F5F7] hover:bg-[#8B5CF6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-3 text-xs">
                    <div className="space-y-1 text-[11px] text-[#9CA3AF]">
                      <div className="flex items-center justify-between">
                        <span>{ver.model || ver.provider}</span>
                        <span>
                          {ver.createdAt
                            ? new Date(ver.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCompareSelection(ver.versionId)}
                        className={`rounded border px-2 py-1 text-[11px] ${
                          isSelectedCompare
                            ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-[#F5F5F7]'
                            : 'border-[#292E39] text-[#9CA3AF] hover:text-[#F5F5F7]'
                        }`}
                      >
                        {isSelectedCompare ? 'Comparing' : 'Compare'}
                      </button>

                      {!isApproved && (
                        <button
                          type="button"
                          onClick={() =>
                            onApproveVersion?.(ver.versionId, {
                              setAsPrimary: false,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                      )}

                      {isApproved && !isPrimary && (
                        <button
                          type="button"
                          onClick={() => onSetPrimaryImage?.(ver.imageId)}
                          className="inline-flex items-center gap-1 rounded border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-2 py-1 text-[11px] font-medium text-[#C4B5FD] hover:bg-[#8B5CF6]/25"
                        >
                          <Crown className="h-3 w-3" />
                          Set Primary
                        </button>
                      )}

                      {!isRejected && (
                        <button
                          type="button"
                          onClick={() => onRejectVersion?.(ver.versionId)}
                          className="inline-flex items-center gap-1 rounded border border-[#292E39] px-2 py-1 text-[11px] text-[#9CA3AF] hover:border-red-500/40 hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewVersion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#292E39] bg-[#11141B]">
            <div className="flex items-center justify-between border-b border-[#292E39] px-4 py-3">
              <div>
                <h4 className="text-sm font-semibold text-[#F5F5F7]">
                  {character.canonicalName} —{' '}
                  {previewVersion.label || VIEW_LABELS[previewVersion.viewType]} v
                  {previewVersion.versionNumber}
                </h4>
                <p className="text-[11px] text-[#9CA3AF]">
                  {previewVersion.model || previewVersion.provider} • Status:{' '}
                  {previewVersion.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVersion(null)}
                className="rounded p-1 text-[#9CA3AF] hover:bg-[#292E39] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[#0D0F14] p-4 text-center">
              <img
                src={resolveGeneratedImageUrl(previewVersion.imageUrl)}
                alt="Character reference preview"
                className="mx-auto max-h-[65vh] rounded object-contain"
              />
              {previewVersion.promptPreview && (
                <div className="mt-4 rounded border border-[#292E39] bg-[#171B24] p-3 text-left text-[11px] text-[#9CA3AF]">
                  <p className="mb-1 font-semibold text-[#F5F5F7]">
                    Prompt Summary
                  </p>
                  <p className="whitespace-pre-wrap">
                    {previewVersion.promptPreview}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {showCompareModal && compareVersions.length === 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#292E39] bg-[#11141B]">
            <div className="flex items-center justify-between border-b border-[#292E39] px-4 py-3">
              <h4 className="text-sm font-semibold text-[#F5F5F7]">
                Side-by-Side Version Comparison — {character.canonicalName}
              </h4>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="rounded p-1 text-[#9CA3AF] hover:bg-[#292E39] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid flex-1 grid-cols-1 gap-4 overflow-auto p-4 md:grid-cols-2">
              {compareVersions.map((ver) => (
                <div
                  key={ver.versionId}
                  className="flex flex-col gap-3 rounded-lg border border-[#292E39] bg-[#171B24] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F5F7]">
                      {ver.label || VIEW_LABELS[ver.viewType]} v{ver.versionNumber}
                    </span>
                    <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[10px] capitalize text-[#9CA3AF]">
                      {ver.status}
                    </span>
                  </div>
                  <div className="flex h-80 items-center justify-center rounded bg-[#0D0F14] p-2">
                    <img
                      src={resolveGeneratedImageUrl(ver.imageUrl)}
                      alt={`Compare ${ver.label}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ver.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          onApproveVersion?.(ver.versionId, {
                            setAsPrimary: false,
                          });
                          setShowCompareModal(false);
                        }}
                        className="rounded border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Approve This Version
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onApproveVersion?.(ver.versionId, { setAsPrimary: true });
                        setShowCompareModal(false);
                      }}
                      className="rounded bg-[#8B5CF6] px-3 py-1 text-xs font-medium text-white hover:bg-[#7C3AED]"
                    >
                      Approve &amp; Set Primary
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
