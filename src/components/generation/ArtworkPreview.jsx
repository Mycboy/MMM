import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { resolveGeneratedImageUrl } from '../../services/imageGenerationService';

export default function ArtworkPreview({
  panel,
  version,
  compareVersion,
  onClose,
}) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!version) return null;

  const primaryUrl = resolveGeneratedImageUrl(version.imageUrl);
  const compareUrl = compareVersion
    ? resolveGeneratedImageUrl(compareVersion.imageUrl)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-preview-title"
    >
      <div
        className="fixed inset-0 bg-black/85 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col rounded-lg border border-[#292E39] bg-[#171B24] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292E39] px-5 py-3.5">
          <div>
            <h2
              id="artwork-preview-title"
              className="text-sm font-semibold text-[#F5F5F7]"
            >
              Panel #{panel.sequenceNumber} —{' '}
              {compareVersion ? 'Compare Versions' : 'Artwork Preview'}
            </h2>
            <p className="text-[11px] text-[#9CA3AF]">
              {version.provider} ({version.model}) • {version.settings?.aspectRatio}{' '}
              • {version.settings?.quality}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!compareVersion && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  aria-label="Zoom out"
                  className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="text-xs text-[#9CA3AF]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                  aria-label="Zoom in"
                  className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label="Reset zoom"
                  className="rounded border border-[#292E39] bg-[#11141B] p-1.5 text-[#9CA3AF] hover:text-[#F5F5F7]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}

            <a
              href={primaryUrl}
              download={version.fileName || `panel_${panel.sequenceNumber}.png`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#8B5CF6]/50"
            >
              <Download className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#11141B] hover:text-[#F5F5F7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0D0F14] p-5">
          {compareVersion ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                  <span className="font-semibold text-[#F5F5F7]">
                    Selected / Current Version
                  </span>
                  <span>{new Date(version.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-center rounded-md border border-[#8B5CF6]/40 bg-[#11141B] p-3">
                  <img
                    src={primaryUrl}
                    alt={`Current version ${version.versionId}`}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F5F5F7]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#9CA3AF]" />
                    <span>Previous Version</span>
                  </span>
                  <span>
                    {new Date(compareVersion.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-center rounded-md border border-[#292E39] bg-[#11141B] p-3">
                  <img
                    src={compareUrl}
                    alt={`Previous version ${compareVersion.versionId}`}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[420px] items-center justify-center overflow-auto">
              <img
                src={primaryUrl}
                alt={`Panel #${panel.sequenceNumber} artwork`}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                className="max-h-[70vh] w-auto rounded border border-[#292E39] object-contain transition-transform"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
