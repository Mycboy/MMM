import { Clock, Layers } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatRelativeDate } from '../services/projectService';
import ProjectMenu from './ProjectMenu';

const STATUS_CONFIG = {
  'in-progress': {
    label: 'In Progress',
    classes: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  },
  draft: {
    label: 'Draft',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
};

const FORMAT_LABELS = {
  manga: 'Manga',
  manhwa: 'Manhwa',
};

function ProjectCoverArtwork({ format, coverImage, title }) {
  if (coverImage) {
    return (
      <div className="relative h-44 w-full overflow-hidden border-b border-[#292E39] bg-[#11141B]">
        <img
          src={coverImage}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const isManga = format === 'manga';

  if (!isManga) {
    return (
      <div className="relative h-44 w-full overflow-hidden border-b border-[#292E39] bg-[#121624]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1B4B] via-[#131829] to-[#0D0F14]" />
        <div className="absolute right-8 top-6 h-16 w-16 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/20" />
        <div className="absolute right-11 top-9 h-10 w-10 rounded-full bg-[#A78BFA]/30 blur-sm" />
        <div className="absolute inset-y-0 left-6 w-px bg-[#292E39]/80" />
        <div className="absolute inset-y-0 right-6 w-px bg-[#292E39]/80" />
        <svg
          className="absolute bottom-0 inset-x-0 h-20 w-full text-[#0D0F14]"
          viewBox="0 0 320 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 80 L0 48 L55 24 L110 52 L175 16 L245 45 L320 22 L320 80 Z"
            fill="currentColor"
          />
        </svg>
        <div className="absolute bottom-3 left-8 flex items-center gap-1.5 text-[11px] font-medium text-[#C4B5FD]/80">
          <Layers className="h-3.5 w-3.5" />
          <span>Vertical Scroll Canvas</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-44 w-full overflow-hidden border-b border-[#292E39] bg-[#13151B]">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#F5F5F7 1px, transparent 1px)',
          backgroundSize: '6px 6px',
        }}
      />
      <div className="absolute inset-3 grid grid-cols-3 gap-2 opacity-80">
        <div className="col-span-2 rounded-sm border border-[#3A4150] bg-[#0D0F14]/80 p-2">
          <div className="h-full w-full bg-[repeating-linear-gradient(135deg,transparent,transparent_7px,rgba(245,245,247,0.12)_7px,rgba(245,245,247,0.12)_8px)]" />
        </div>
        <div className="col-span-1 flex flex-col gap-2">
          <div className="flex-1 rounded-sm border border-[#3A4150] bg-[#1D212C]" />
          <div className="flex-1 rounded-sm border border-[#3A4150] bg-[#0D0F14]" />
        </div>
      </div>
      <div className="absolute bottom-3 left-4 text-[11px] font-medium text-[#9CA3AF]">
        Monochrome Ink Panels
      </div>
    </div>
  );
}

export default function ProjectCard({ project, onRename, onDelete }) {
  const navigate = useNavigate();
  const isManga = project.format === 'manga';
  const formatLabel = FORMAT_LABELS[project.format] || 'Manga';
  const statusInfo = STATUS_CONFIG[project.status] || STATUS_CONFIG.draft;
  const workspacePath = `/projects/${project.id}`;

  const handleCardClick = () => {
    navigate(workspacePath);
  };

  return (
    <article
      onClick={handleCardClick}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-[#292E39] bg-[#171B24] transition-colors hover:border-[#3A4150]"
    >
      <div className="relative">
        <ProjectCoverArtwork
          format={project.format}
          coverImage={project.coverImage}
          title={project.title}
        />

        {/* Format badge */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
              isManga
                ? 'border-[#3A4150] bg-[#0D0F14]/90 text-[#F5F5F7]'
                : 'border-[#8B5CF6]/50 bg-[#0D0F14]/90 text-[#C4B5FD]'
            }`}
          >
            {formatLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={workspacePath}
              onClick={(event) => event.stopPropagation()}
              className="min-w-0 flex-1 truncate text-base font-semibold text-[#F5F5F7] transition-colors group-hover:text-white focus:outline-none focus-visible:underline"
            >
              {project.title}
            </Link>

            <ProjectMenu
              projectTitle={project.title}
              onRename={() => onRename(project)}
              onDelete={() => onDelete(project)}
            />
          </div>

          {project.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-[#9CA3AF]">
              {project.description}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#292E39]/80 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{formatRelativeDate(project.updatedAt)}</span>
          </div>

          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${statusInfo.classes}`}
          >
            {statusInfo.label}
          </span>
        </div>
      </div>
    </article>
  );
}
