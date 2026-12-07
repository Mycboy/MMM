import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  Clock,
  Image as ImageIcon,
  Layers,
  Pencil,
  ScrollText,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { formatRelativeDate } from '../services/projectService';
import {
  deleteStoryByProjectId,
  getStoryByProjectId,
  importStoryForProject,
  updateStoryChapters,
} from '../services/storyService';
import StoryUploader from '../components/StoryUploader';
import StoryPreview from '../components/StoryPreview';
import AnalysisDashboard from '../components/analysis/AnalysisDashboard';
import CharacterBibleDashboard from '../components/characterBible/CharacterBibleDashboard';
import StoryboardDashboard from '../components/storyboard/StoryboardDashboard';
import GenerationDashboard from '../components/generation/GenerationDashboard';
import { deleteAnalysisByProjectId } from '../services/analysisService';
import {
  getCharacterBible,
  syncCharactersFromAnalysis,
} from '../services/characterBibleService';
import {
  deleteStoryboardByProjectId,
  getProjectStoryboard,
} from '../services/storyboardService';
import {
  deleteArtworkByProjectId,
  getProjectArtworkData,
} from '../services/imageGenerationService';

const FORMAT_META = {
  manga: {
    label: 'Manga',
    icon: BookOpenCheck,
    badgeClasses: 'border-[#3A4150] bg-[#11141B] text-[#F5F5F7]',
  },
  manhwa: {
    label: 'Manhwa',
    icon: ScrollText,
    badgeClasses: 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  },
};

const STATUS_META = {
  'in-progress': {
    label: 'In Progress',
    classes: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]',
  },
  draft: {
    label: 'Draft',
    classes: 'border-[#292E39] bg-[#11141B] text-[#9CA3AF]',
  },
};

function WorkspaceContent({
  project,
  onRenameProject,
  onDeleteProject,
  onUpdateProject,
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [story, setStory] = useState(() => getStoryByProjectId(project.id));
  const [isReplacing, setIsReplacing] = useState(false);
  const [bibleVersion, setBibleVersion] = useState(0);
  const [characterCount, setCharacterCount] = useState(
    () => getCharacterBible(project.id).length,
  );

  const tabParam = searchParams.get('tab');
  const activeTab =
    tabParam === 'characters'
      ? 'characters'
      : tabParam === 'storyboard'
        ? 'storyboard'
        : tabParam === 'artwork'
          ? 'artwork'
          : 'story';

  const setActiveTab = (tab, extraParams = {}) => {
    if (tab === 'characters') {
      setCharacterCount(getCharacterBible(project.id).length);
      setSearchParams({ tab: 'characters', ...extraParams });
    } else if (tab === 'storyboard') {
      setSearchParams({ tab: 'storyboard', ...extraParams });
    } else if (tab === 'artwork') {
      setSearchParams({ tab: 'artwork', ...extraParams });
    } else {
      setSearchParams({});
    }
  };

  const artworkCount = (() => {
    const aw = story
      ? getProjectArtworkData(project.id, story.storyId, project.format)
      : null;
    if (!aw?.panels) return 0;
    return Object.values(aw.panels).filter(
      (p) => (p?.versions?.length || 0) > 0,
    ).length;
  })();

  const plannedPanelCount = (() => {
    const sb = story ? getProjectStoryboard(project.id, story.storyId) : null;
    if (!sb?.scenes) return 0;
    return Object.values(sb.scenes).reduce(
      (sum, sc) => sum + (sc?.panels?.length || 0),
      0,
    );
  })();

  const formatInfo = FORMAT_META[project.format] || FORMAT_META.manga;
  const statusInfo = STATUS_META[project.status] || STATUS_META.draft;
  const FormatIcon = formatInfo.icon;

  const handleImportStory = (parsedStory) => {
    deleteAnalysisByProjectId(project.id);
    deleteStoryboardByProjectId(project.id);
    deleteArtworkByProjectId(project.id);
    const saved = importStoryForProject({
      projectId: project.id,
      originalFileName: parsedStory.originalFileName,
      fileType: parsedStory.fileType,
      extractedText: parsedStory.extractedText,
      chapters: parsedStory.chapters,
    });
    setStory(saved);
    setIsReplacing(false);

    if (onUpdateProject) {
      onUpdateProject(project.id, { status: 'in-progress' });
    }
  };

  const handleUpdateChapters = (nextChapters) => {
    const updated = updateStoryChapters(project.id, nextChapters);
    setStory(updated);

    if (onUpdateProject) {
      onUpdateProject(project.id, {});
    }
  };

  const handleRemoveStory = () => {
    deleteStoryByProjectId(project.id);
    deleteAnalysisByProjectId(project.id);
    deleteStoryboardByProjectId(project.id);
    deleteArtworkByProjectId(project.id);
    setStory(null);
    setIsReplacing(false);

    if (onUpdateProject) {
      onUpdateProject(project.id, { status: 'draft' });
    }
  };

  const handleAnalysisUpdated = (analysisRecord) => {
    if (!story) return;
    const synced = syncCharactersFromAnalysis(
      project.id,
      story.storyId,
      analysisRecord,
      story.chapters,
    );
    setCharacterCount(synced.length);
    setBibleVersion((v) => v + 1);
  };

  return (
    <div className="space-y-6">
      {/* Top navigation & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 rounded-md border border-[#292E39] bg-[#171B24] px-3.5 py-2 text-sm font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330]"
        >
          <ArrowLeft className="h-4 w-4 text-[#9CA3AF]" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRenameProject(project)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-3 py-2 text-xs font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#9CA3AF]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteProject(project)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#171B24] px-3 py-2 text-xs font-medium text-red-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Project metadata header */}
      <section className="rounded-lg border border-[#292E39] bg-[#171B24] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-medium ${formatInfo.badgeClasses}`}
              >
                <FormatIcon className="h-3.5 w-3.5" />
                <span>{formatInfo.label}</span>
              </span>
              <span
                className={`inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-medium ${statusInfo.classes}`}
              >
                {statusInfo.label}
              </span>
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-[#F5F5F7]">
              {project.title}
            </h2>

            {project.description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-[#9CA3AF]">
                {project.description}
              </p>
            ) : (
              <p className="text-sm text-[#9CA3AF]/70">
                No project description added yet.
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-[#292E39] bg-[#11141B] px-3 py-1.5 text-xs text-[#9CA3AF]">
            <Clock className="h-3.5 w-3.5" />
            <span>Updated {formatRelativeDate(project.updatedAt)}</span>
          </div>
        </div>

        {/* Workspace Section Switcher */}
        <div
          role="tablist"
          aria-label="Workspace sections"
          className="mt-5 flex flex-wrap gap-2 border-t border-[#292E39] pt-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'story'}
            onClick={() => setActiveTab('story')}
            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'story'
                ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                : 'border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]'
            }`}
          >
            <BookOpen
              className={`h-3.5 w-3.5 ${
                activeTab === 'story' ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
              }`}
            />
            <span>Story &amp; Analysis</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'characters'}
            onClick={() => setActiveTab('characters')}
            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'characters'
                ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                : 'border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]'
            }`}
          >
            <Users
              className={`h-3.5 w-3.5 ${
                activeTab === 'characters' ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
              }`}
            />
            <span>Character Bible</span>
            <span className="rounded bg-[#0D0F14] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
              {characterCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'storyboard'}
            onClick={() => setActiveTab('storyboard')}
            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'storyboard'
                ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                : 'border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]'
            }`}
          >
            <Layers
              className={`h-3.5 w-3.5 ${
                activeTab === 'storyboard' ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
              }`}
            />
            <span>Storyboard</span>
            <span className="rounded bg-[#0D0F14] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
              {plannedPanelCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'artwork'}
            onClick={() => setActiveTab('artwork')}
            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              activeTab === 'artwork'
                ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#F5F5F7]'
                : 'border-[#292E39] bg-[#11141B] text-[#9CA3AF] hover:border-[#3A4150] hover:text-[#F5F5F7]'
            }`}
          >
            <ImageIcon
              className={`h-3.5 w-3.5 ${
                activeTab === 'artwork' ? 'text-[#8B5CF6]' : 'text-[#9CA3AF]'
              }`}
            />
            <span>Artwork</span>
            <span className="rounded bg-[#0D0F14] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
              {artworkCount}
            </span>
          </button>
        </div>
      </section>

      {/* Active Workspace Tab */}
      {activeTab === 'characters' ? (
        <CharacterBibleDashboard
          key={`bible-${project.id}-${bibleVersion}-${searchParams.get('character') || ''}-${searchParams.get('section') || ''}`}
          projectId={project.id}
          story={story}
          format={project.format}
          initialCharacterId={searchParams.get('character')}
          initialSection={searchParams.get('section') || 'identity'}
        />
      ) : activeTab === 'storyboard' ? (
        <StoryboardDashboard
          key={`storyboard-${project.id}-${story?.storyId || 'none'}`}
          project={project}
          story={story}
          onOpenCharacterBible={() => setActiveTab('characters')}
          onOpenArtworkPanel={(panel) =>
            setActiveTab('artwork', panel?.panelId ? { panel: panel.panelId } : {})
          }
        />
      ) : activeTab === 'artwork' ? (
        <GenerationDashboard
          key={`artwork-${project.id}-${story?.storyId || 'none'}`}
          project={project}
          story={story}
          initialFocusPanelId={searchParams.get('panel')}
          onOpenCharacterReference={(characterId) =>
            setActiveTab(
              'characters',
              characterId
                ? { character: characterId, section: 'references' }
                : {},
            )
          }
        />
      ) : !story || isReplacing ? (
        <StoryUploader
          hasExistingStory={Boolean(story)}
          onImportStory={handleImportStory}
          onCancelReplace={story ? () => setIsReplacing(false) : undefined}
        />
      ) : (
        <div className="space-y-8">
          <StoryPreview
            key={story.storyId}
            story={story}
            onUpdateChapters={handleUpdateChapters}
            onReplaceStory={() => setIsReplacing(true)}
            onRemoveStory={handleRemoveStory}
          />

          <AnalysisDashboard
            key={`analysis-${story.storyId}`}
            projectId={project.id}
            story={story}
            onAnalysisUpdated={handleAnalysisUpdated}
            onOpenCharacterBible={() => setActiveTab('characters')}
          />
        </div>
      )}
    </div>
  );
}

export default function ProjectWorkspace({
  projects,
  onRenameProject,
  onDeleteProject,
  onUpdateProject,
}) {
  const { projectId } = useParams();
  const project = projects.find((item) => item.id === projectId);

  if (!project) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-[#292E39] bg-[#171B24]/60 px-6 py-16 text-center">
        <h2 className="text-xl font-semibold text-[#F5F5F7]">
          Project not found
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#9CA3AF]">
          This project may have been deleted or the workspace link is invalid.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#8B5CF6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7C3AED]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    );
  }

  return (
    <WorkspaceContent
      key={project.id}
      project={project}
      onRenameProject={onRenameProject}
      onDeleteProject={onDeleteProject}
      onUpdateProject={onUpdateProject}
    />
  );
}
