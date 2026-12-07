import { FolderOpen, Plus, SearchX, Sparkles } from 'lucide-react';
import CreationCard from '../components/CreationCard';
import ProjectCard from '../components/ProjectCard';

export function ProjectsEmptyState({
  isFiltered,
  searchQuery,
  onClearSearch,
  onOpenModal,
}) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#292E39] bg-[#11141B] text-[#9CA3AF]">
          <SearchX className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#F5F5F7]">
          No matching projects
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-[#9CA3AF]">
          No projects matched &ldquo;{searchQuery}&rdquo;. Try another title or clear your search filter.
        </p>
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-5 rounded-md border border-[#292E39] bg-[#171B24] px-4 py-2 text-sm font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330]"
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#292E39] bg-[#171B24]/50 px-6 py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
        <FolderOpen className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#F5F5F7]">
        No projects yet
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#9CA3AF]">
        Start your first manga or manhwa studio project to organize chapters, panels, and characters.
      </p>
      <div className="mt-5">
        <button
          type="button"
          onClick={() => onOpenModal('manga')}
          className="inline-flex items-center gap-2 rounded-md bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7C3AED] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <Plus className="h-4 w-4" />
          <span>Create Your First Project</span>
        </button>
      </div>
    </div>
  );
}

export default function Dashboard({
  projects,
  totalProjectsCount,
  searchQuery,
  onClearSearch,
  onOpenModal,
  onRenameProject,
  onDeleteProject,
}) {
  const isFiltered = Boolean(searchQuery.trim()) && totalProjectsCount > 0;

  return (
    <div className="space-y-10">
      {/* Welcome & Creation Section */}
      <section aria-labelledby="welcome-heading" className="space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-2.5 py-1 text-xs font-medium text-[#9CA3AF]">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>Creative Studio Workspace</span>
          </div>
          <h2
            id="welcome-heading"
            className="text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl"
          >
            Bring your stories to life.
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
            Transform your written stories into stunning manga and manhwa.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <CreationCard
            format="manga"
            title="Create Manga"
            description="Create traditional Japanese-style manga pages."
            buttonLabel="Create Manga"
            onSelect={onOpenModal}
          />
          <CreationCard
            format="manhwa"
            title="Create Manhwa"
            description="Create cinematic, vertically scrolling manhwa."
            buttonLabel="Create Manhwa"
            onSelect={onOpenModal}
          />
        </div>
      </section>

      {/* Recent Projects Section */}
      <section aria-labelledby="recent-projects-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2
              id="recent-projects-heading"
              className="text-lg font-semibold tracking-tight text-[#F5F5F7]"
            >
              Recent Projects
            </h2>
            <span className="rounded border border-[#292E39] bg-[#171B24] px-2 py-0.5 text-xs font-medium text-[#9CA3AF]">
              {projects.length}
            </span>
          </div>
        </div>

        {projects.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onRename={onRenameProject}
                onDelete={onDeleteProject}
              />
            ))}
          </div>
        ) : (
          <ProjectsEmptyState
            isFiltered={isFiltered}
            searchQuery={searchQuery}
            onClearSearch={onClearSearch}
            onOpenModal={onOpenModal}
          />
        )}
      </section>
    </div>
  );
}
