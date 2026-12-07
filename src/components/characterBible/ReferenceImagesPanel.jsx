import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
} from 'lucide-react';
import {
  REFERENCE_IMAGE_LABELS,
  generateReferenceImageId,
} from '../../services/characterBibleService';
import {
  getReferenceImageBlob,
  saveReferenceImageBlob,
} from '../../services/referenceImageStorage';
import { resolveGeneratedImageUrl } from '../../services/imageGenerationService';
import { formatFileSize } from '../../services/documentParser';
import CharacterReferenceStudio from './CharacterReferenceStudio';

const ACCEPTED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

function ReferenceImageCard({
  image,
  onSetPrimary,
  onUpdateMeta,
  onRemove,
}) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [notesDraft, setNotesDraft] = useState(image.notes || '');

  useEffect(() => {
    if (image.imageUrl) return undefined;

    let active = true;
    let objectUrl = null;

    getReferenceImageBlob(image.imageId)
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPreviewUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [image.imageId, image.imageUrl]);

  const effectivePreviewUrl = image.imageUrl
    ? resolveGeneratedImageUrl(image.imageUrl)
    : previewUrl;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-[#292E39] bg-[#11141B]">
      <div className="relative h-48 w-full overflow-hidden border-b border-[#292E39] bg-[#0D0F14] flex items-center justify-center">
        {effectivePreviewUrl ? (
          <img
            src={effectivePreviewUrl}
            alt={`${image.label} — ${image.fileName}`}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-xs text-[#9CA3AF]">Loading preview...</span>
        )}

        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          {image.isPrimary && (
            <span className="inline-flex items-center gap-1 rounded border border-[#8B5CF6]/60 bg-[#0D0F14]/90 px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
              <Star className="h-3 w-3 fill-[#8B5CF6] text-[#8B5CF6]" />
              <span>Primary</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onRemove(image.imageId)}
          aria-label={`Remove ${image.fileName}`}
          className="absolute right-2.5 top-2.5 rounded-md border border-[#292E39] bg-[#0D0F14]/90 p-1.5 text-[#9CA3AF] transition-colors hover:border-red-500/40 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5 space-y-3">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-medium text-[#F5F5F7]">
              {image.fileName}
            </p>
            <span className="shrink-0 text-[11px] text-[#9CA3AF]">
              {formatFileSize(image.size)}
            </span>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              View / Label
            </label>
            <select
              value={image.label}
              onChange={(e) =>
                onUpdateMeta(image.imageId, { label: e.target.value })
              }
              className="h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
            >
              {REFERENCE_IMAGE_LABELS.map((lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3AF]">
              Reference Notes
            </label>
            <input
              type="text"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => {
                if (notesDraft !== (image.notes || '')) {
                  onUpdateMeta(image.imageId, { notes: notesDraft.trim() });
                }
              }}
              placeholder="e.g., Hair parted left, scar under eye..."
              className="h-8 w-full rounded border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] placeholder-[#9CA3AF]/50 focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>

        {!image.isPrimary && (
          <button
            type="button"
            onClick={() => onSetPrimary(image.imageId)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-[#292E39] bg-[#171B24] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#8B5CF6]/50 hover:text-white"
          >
            <Star className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>Set as Primary</span>
          </button>
        )}
      </div>
    </article>
  );
}

export default function ReferenceImagesPanel({
  projectId,
  storyId,
  format = 'Manga',
  character,
  onAddImageMeta,
  onUpdateImageMeta,
  onRemoveImage,
  onVersionsRecorded,
  onApproveDesignVersion,
  onRejectDesignVersion,
  onSetPrimaryApprovedReference,
  onJumpToProfileTab,
}) {
  const [selectedLabel, setSelectedLabel] = useState('Front View');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFilesSelected = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    setError('');
    setIsUploading(true);

    try {
      for (const file of files) {
        if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
          throw new Error(
            `Unsupported image format "${file.name}". Please upload PNG, JPEG, WEBP, or GIF files.`,
          );
        }

        const imageId = generateReferenceImageId();
        await saveReferenceImageBlob({
          imageId,
          projectId,
          characterId: character.id,
          file,
        });

        await onAddImageMeta({
          imageId,
          fileName: file.name,
          mimeType: file.type,
          size: file.size,
          label: selectedLabel,
          notes: '',
        });
      }
    } catch (err) {
      setError(err?.message || 'Unable to upload reference image.');
    } finally {
      setIsUploading(false);
    }
  };

  const images = character.referenceImages || [];

  return (
    <div className="space-y-6">
      <CharacterReferenceStudio
        projectId={projectId}
        storyId={storyId}
        format={format}
        character={character}
        onVersionsRecorded={onVersionsRecorded}
        onApproveVersion={onApproveDesignVersion}
        onRejectVersion={onRejectDesignVersion}
        onSetPrimaryImage={onSetPrimaryApprovedReference}
        onJumpToProfileTab={onJumpToProfileTab}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292E39] bg-[#11141B] p-4">
        <div className="space-y-0.5">
          <h4 className="text-sm font-semibold text-[#F5F5F7]">
            Approved Character Reference Images ({images.filter((img) => img.approved !== false).length})
          </h4>
          <p className="text-xs text-[#9CA3AF]">
            Approved AI character sheets and manual reference uploads below are used directly by panel artwork generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedLabel}
            onChange={(e) => setSelectedLabel(e.target.value)}
            aria-label="Default label for uploaded images"
            className="h-9 rounded-md border border-[#292E39] bg-[#0D0F14] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8B5CF6] focus:outline-none"
          >
            {REFERENCE_IMAGE_LABELS.map((lbl) => (
              <option key={lbl} value={lbl}>
                {lbl}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFilesSelected}
            className="hidden"
            aria-label="Upload character reference images"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#8B5CF6] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED] disabled:opacity-60"
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span>{isUploading ? 'Uploading...' : 'Upload Images'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {images.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#11141B]/50 px-6 py-10 text-center">
          <ImagePlus className="h-6 w-6 text-[#9CA3AF]" />
          <p className="mt-2.5 text-sm font-medium text-[#F5F5F7]">
            No reference images uploaded yet
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3AF]">
            Upload Front View, Side View, Facial Expression, or Outfit Reference images to anchor visual consistency.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image) => (
            <ReferenceImageCard
              key={image.imageId}
              image={image}
              onSetPrimary={(imageId) =>
                onUpdateImageMeta(imageId, { isPrimary: true })
              }
              onUpdateMeta={onUpdateImageMeta}
              onRemove={onRemoveImage}
            />
          ))}
        </div>
      )}
    </div>
  );
}
