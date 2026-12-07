import { CheckCircle2, Columns2, Download, Layers } from 'lucide-react';
import { resolveGeneratedImageUrl } from '../../services/imageGenerationService';

export default function VersionHistory({
  versions,
  activeVersionId,
  approvedVersionId,
  onSelectActive,
  onToggleApprove,
  onCompare,
}) {
  if (!versions || versions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 border-t border-[#292E39] pt-3">
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#9CA3AF]">
          <Layers className="h-3.5 w-3.5 text-[#8B5CF6]" />
          <span>Version History ({versions.length})</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {versions.map((ver, idx) => {
          const isActive = ver.versionId === activeVersionId;
          const isApproved = ver.versionId === approvedVersionId;
          const imgUrl = resolveGeneratedImageUrl(ver.imageUrl);
          const otherVersion =
            versions.find((v) => v.versionId !== ver.versionId) || null;

          return (
            <div
              key={ver.versionId}
              className={`flex items-center gap-3 rounded-md border p-2.5 text-xs ${
                isActive
                  ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/10'
                  : 'border-[#292E39] bg-[#11141B]'
              }`}
            >
              <img
                src={imgUrl}
                alt={`Version ${versions.length - idx}`}
                className="h-14 w-12 shrink-0 rounded border border-[#292E39] bg-[#0D0F14] object-cover"
              />

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#F5F5F7]">
                    v{versions.length - idx}
                  </span>
                  {isActive && (
                    <span className="rounded bg-[#8B5CF6]/25 px-1.5 py-0.5 text-[10px] font-medium text-[#C4B5FD]">
                      Active
                    </span>
                  )}
                  {isApproved && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      <span>Approved</span>
                    </span>
                  )}
                </div>

                <p className="truncate text-[10px] text-[#9CA3AF]">
                  {ver.model} • {new Date(ver.createdAt).toLocaleTimeString()}
                </p>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectActive(ver.versionId)}
                      className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[10px] text-[#F5F5F7] hover:border-[#8B5CF6]/50"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleApprove(ver.versionId)}
                    className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[10px] text-[#F5F5F7] hover:border-emerald-500/40"
                  >
                    {isApproved ? 'Unapprove' : 'Approve'}
                  </button>
                  {otherVersion && (
                    <button
                      type="button"
                      onClick={() => onCompare(ver, otherVersion)}
                      className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[10px] text-[#9CA3AF] hover:text-[#F5F5F7]"
                    >
                      <Columns2 className="h-2.5 w-2.5" />
                      <span>Compare</span>
                    </button>
                  )}
                  <a
                    href={imgUrl}
                    download={ver.fileName}
                    className="inline-flex items-center gap-1 rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-[10px] text-[#9CA3AF] hover:text-[#F5F5F7]"
                  >
                    <Download className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
