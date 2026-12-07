import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Trash2,
  User,
} from 'lucide-react';
import {
  APPROVAL_STATUSES,
  getCharacterCompletion,
  getFieldValue,
  hasPendingConflicts,
} from '../../services/characterBibleService';
import { getReferenceImageBlob } from '../../services/referenceImageStorage';
import { resolveGeneratedImageUrl } from '../../services/imageGenerationService';
import { formatRelativeDate } from '../../services/projectService';

const STATUS_BADGE = {
  [APPROVAL_STATUSES.APPROVED]: {
    label: 'Approved',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  [APPROVAL_STATUSES.NEEDS_REVIEW]: {
    label: 'Needs Review',
    classes: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  [APPROVAL_STATUSES.DRAFT]: {
    label: 'Draft',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
};

export default function CharacterBibleCard({
  character,
  onSelect,
  onDelete,
}) {
  const approvedRefs = (character.referenceImages || []).filter(
    (img) => img.approved !== false,
  );
  const primaryImage =
    approvedRefs.find((img) => img.isPrimary) || approvedRefs[0] || null;

  const [loadedPortrait, setLoadedPortrait] = useState({
    imageId: null,
    url: null,
  });

  useEffect(() => {
    if (!primaryImage?.imageId || primaryImage?.imageUrl) return undefined;

    let active = true;
    let objectUrl = null;

    getReferenceImageBlob(primaryImage.imageId)
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setLoadedPortrait({ imageId: primaryImage.imageId, url: objectUrl });
      })
      .catch(() => {
        if (active) setLoadedPortrait({ imageId: primaryImage.imageId, url: null });
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [primaryImage?.imageId, primaryImage?.imageUrl]);

  const portraitUrl = primaryImage?.imageUrl
    ? resolveGeneratedImageUrl(primaryImage.imageUrl)
    : primaryImage?.imageId && loadedPortrait.imageId === primaryImage.imageId
      ? loadedPortrait.url
      : null;

  const role = getFieldValue(character, 'roleInStory');
  const firstAppearance = getFieldValue(character, 'firstAppearance');
  const aliases = getFieldValue(character, 'aliases') || [];
  const completion = getCharacterCompletion(character);
  const statusInfo =
    STATUS_BADGE[character.approvalStatus] ||
    STATUS_BADGE[APPROVAL_STATUSES.DRAFT];
  const hasConflict = hasPendingConflicts(character);

  return (
    <article
      onClick={() => onSelect(character.id)}
      className="group flex cursor-pointer flex-col justify-between rounded-lg border border-[#292E39] bg-[#171B24] p-4 transition-colors hover:border-[#3A4150]"
    >
      <div className="space-y-3.5">
        {/* Top portrait & identity */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={character.canonicalName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-6 w-6" />
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <h4 className="truncate text-base font-semibold text-[#F5F5F7] group-hover:text-white">
                {character.canonicalName}
              </h4>
              {aliases.length > 0 && (
                <p className="truncate text-xs text-[#9CA3AF]">
                  aka {aliases.join(', ')}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium ${statusInfo.classes}`}
                >
                  {character.approvalStatus === APPROVAL_STATUSES.APPROVED && (
                    <CheckCircle2 className="h-2.5 w-2.5" />
                  )}
                  {hasConflict && <AlertTriangle className="h-2.5 w-2.5" />}
                  <span>{statusInfo.label}</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete(character);
            }}
            aria-label={`Delete ${character.canonicalName}`}
            className="rounded-md border border-transparent p-1.5 text-[#9CA3AF] transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Role & First appearance */}
        <dl className="grid grid-cols-2 gap-2.5 border-t border-[#292E39]/80 pt-3 text-xs">
          <div className="min-w-0">
            <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              Role
            </dt>
            <dd className="mt-0.5 truncate text-[#F5F5F7]">{role}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              First Appearance
            </dt>
            <dd className="mt-0.5 truncate text-[#F5F5F7]">
              {firstAppearance}
            </dd>
          </div>
        </dl>

        {/* Completion meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9CA3AF]">Profile Completion</span>
            <span className="font-medium text-[#F5F5F7]">
              {completion.label} ({completion.percent}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#11141B]">
            <div
              className="h-full rounded-full bg-[#8B5CF6] transition-all"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer timestamp */}
      <div className="mt-4 flex items-center justify-between border-t border-[#292E39]/80 pt-3 text-[11px] text-[#9CA3AF]">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3 w-3" />
          <span>Updated {formatRelativeDate(character.updatedAt)}</span>
        </span>
        <span>
          {(character.referenceImages || []).length}{' '}
          {(character.referenceImages || []).length === 1 ? 'ref' : 'refs'}
        </span>
      </div>
    </article>
  );
}
