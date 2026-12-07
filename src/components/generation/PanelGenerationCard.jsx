import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { resolveGeneratedImageUrl } from '../../services/imageGenerationService';
import VersionHistory from './VersionHistory';

export default function PanelGenerationCard({
  panel,
  panelArtworkMeta,
  characterBible,
  activeJob,
  isProviderConfigured,
  isSelected,
  onToggleSelect,
  onGeneratePanel,
  onSelectActiveVersion,
  onToggleApproveVersion,
  onPreviewVersion,
  onOpenCharacterReference,
}) {
  const versions = panelArtworkMeta?.versions || [];
  const activeVersion =
    versions.find((v) => v.versionId === panelArtworkMeta?.activeVersionId) ||
    versions[0] ||
    null;

  const isApproved =
    Boolean(activeVersion) &&
    panelArtworkMeta?.approvedVersionId === activeVersion.versionId;

  const isBusy =
    activeJob &&
    (activeJob.status === 'pending' ||
      activeJob.status === 'queued' ||
      activeJob.status === 'generating');

  const consistencyWarnings = [];
  const missingReferenceCharacters = [];
  for (const charRef of panel.charactersPresent || []) {
    const bibleEntry = (characterBible || []).find(
      (c) => c.characterId === charRef.characterId,
    );
    if (!bibleEntry) {
      consistencyWarnings.push(
        `${charRef.canonicalName} is not linked to Character Bible.`,
      );
      continue;
    }
    if (!bibleEntry.approved) {
      consistencyWarnings.push(
        `${bibleEntry.canonicalName} profile is unapproved.`,
      );
    }
    const approvedRefs = (bibleEntry.referenceImages || []).filter(
      (img) => img.approved !== false,
    );
    if (approvedRefs.length === 0) {
      consistencyWarnings.push(
        `${bibleEntry.canonicalName} has no approved reference image (lower consistency).`,
      );
      missingReferenceCharacters.push({
        characterId: bibleEntry.characterId,
        canonicalName: bibleEntry.canonicalName,
      });
    }
  }

  const activeImageUrl = activeVersion
    ? resolveGeneratedImageUrl(activeVersion.imageUrl)
    : null;

  return (
    <article className="rounded-lg border border-[#292E39] bg-[#171B24] p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292E39] pb-3.5">
        <div className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(panel.panelId)}
            aria-label={`Select Panel ${panel.sequenceNumber}`}
            className="mt-1 h-4 w-4 rounded border-[#292E39] accent-[#8B5CF6]"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-2 py-0.5 text-xs font-semibold text-[#F5F5F7]">
                Panel #{panel.sequenceNumber}
              </span>
              <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
                {panel.shotType} • {panel.cameraAngle}
              </span>
              {isApproved && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Artwork Approved</span>
                </span>
              )}
            </div>
            <h4 className="text-sm font-semibold text-[#F5F5F7]">
              {panel.storyEvent}
            </h4>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onGeneratePanel(panel, Boolean(activeVersion))}
          disabled={isBusy || !isProviderConfigured}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : activeVersion ? (
            <RefreshCw className="h-3.5 w-3.5" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          <span>
            {isBusy
              ? activeJob.status === 'generating'
                ? 'Generating...'
                : 'Queued...'
              : activeVersion
                ? 'Regenerate'
                : 'Generate Artwork'}
          </span>
        </button>
      </div>

      {/* Consistency warnings */}
      {consistencyWarnings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{consistencyWarnings.join(' ')}</span>
          </div>
          {onOpenCharacterReference && missingReferenceCharacters.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {missingReferenceCharacters.map((charItem) => (
                <button
                  key={charItem.characterId}
                  type="button"
                  onClick={() => onOpenCharacterReference(charItem.characterId)}
                  className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-100 hover:bg-amber-500/30"
                >
                  Generate {charItem.canonicalName} Reference
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split: Artwork & Metadata */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Artwork Preview Box */}
        <div className="lg:col-span-5">
          <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-md border border-[#292E39] bg-[#0D0F14]">
            {activeImageUrl ? (
              <>
                <img
                  src={activeImageUrl}
                  alt={`Panel #${panel.sequenceNumber} generated artwork`}
                  className="max-h-[340px] w-full object-contain"
                />
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onPreviewVersion(panel, activeVersion, null)}
                    aria-label="Zoom artwork"
                    className="rounded border border-[#292E39] bg-[#0D0F14]/90 p-1.5 text-[#F5F5F7] hover:border-[#8B5CF6]/50"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={activeImageUrl}
                    download={
                      activeVersion.fileName ||
                      `panel_${panel.sequenceNumber}.png`
                    }
                    aria-label="Download artwork"
                    className="rounded border border-[#292E39] bg-[#0D0F14]/90 p-1.5 text-[#F5F5F7] hover:border-[#8B5CF6]/50"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
              </>
            ) : (
              <div className="px-4 py-8 text-center space-y-2">
                <ImageIcon className="mx-auto h-7 w-7 text-[#9CA3AF]/60" />
                <p className="text-xs font-medium text-[#9CA3AF]">
                  No artwork generated yet
                </p>
                <p className="text-[11px] text-[#9CA3AF]/70">
                  {isProviderConfigured
                    ? 'Click Generate Artwork to render this panel.'
                    : 'Configure an image provider in backend/.env to generate artwork.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Storyboard & Generation Details */}
        <div className="lg:col-span-7 space-y-3 text-xs">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              Storyboard Visual Direction
            </p>
            <p className="mt-1 leading-relaxed text-[#E5E7EB]">
              {panel.visualDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 rounded border border-[#292E39]/80 bg-[#11141B] p-3 sm:grid-cols-2">
            <div>
              <span className="text-[#9CA3AF]">Environment: </span>
              <span className="text-[#F5F5F7]">
                {panel.environmentAndBackground}
              </span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">Lighting: </span>
              <span className="text-[#F5F5F7]">
                {panel.lightingAndAtmosphere}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[#9CA3AF]">Characters: </span>
              <span className="text-[#F5F5F7]">
                {panel.charactersPresent?.length > 0
                  ? panel.charactersPresent
                      .map((c) => `${c.canonicalName} (${c.characterId})`)
                      .join(', ')
                  : 'None'}
              </span>
            </div>
          </div>

          {activeVersion && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#292E39]/80 bg-[#11141B] px-3 py-2">
              <div className="space-y-0.5 text-[11px] text-[#9CA3AF]">
                <p>
                  Provider:{' '}
                  <strong className="text-[#F5F5F7]">
                    {activeVersion.provider}
                  </strong>{' '}
                  • Model:{' '}
                  <strong className="text-[#F5F5F7]">
                    {activeVersion.model}
                  </strong>
                </p>
                <p>
                  Generated:{' '}
                  {new Date(activeVersion.createdAt).toLocaleString()} •{' '}
                  {activeVersion.settings?.aspectRatio} •{' '}
                  {activeVersion.settings?.quality}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onToggleApproveVersion(
                    panel.panelId,
                    activeVersion.versionId,
                  )
                }
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium ${
                  isApproved
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-[#292E39] bg-[#171B24] text-[#F5F5F7] hover:border-emerald-500/40'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>{isApproved ? 'Approved' : 'Approve Artwork'}</span>
              </button>
            </div>
          )}

          {activeJob?.status === 'failed' && activeJob.error && (
            <div className="rounded border border-red-500/40 bg-red-500/10 p-2.5 text-[11px] text-red-300">
              Last generation error: {activeJob.error}
            </div>
          )}
        </div>
      </div>

      {/* Version History */}
      <VersionHistory
        versions={versions}
        activeVersionId={panelArtworkMeta?.activeVersionId}
        approvedVersionId={panelArtworkMeta?.approvedVersionId}
        onSelectActive={(verId) =>
          onSelectActiveVersion(panel.panelId, verId)
        }
        onToggleApprove={(verId) =>
          onToggleApproveVersion(panel.panelId, verId)
        }
        onCompare={(ver, other) => onPreviewVersion(panel, ver, other)}
      />
    </article>
  );
}
