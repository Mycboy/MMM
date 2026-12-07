import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  LayoutTemplate,
  Settings,
  UserCog,
  Users,
} from 'lucide-react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ProjectCard from './components/ProjectCard';
import CreateProjectModal from './components/CreateProjectModal';
import ConfirmDeleteModal from './components/ConfirmDeleteModal';
import Dashboard, { ProjectsEmptyState } from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import { useProjects } from './hooks/useProjects';
import { getCharacterBible } from './services/characterBibleService';

const NAV_PATHS = {
  dashboard: '/',
  projects: '/projects',
  characters: '/characters',
  library: '/library',
  templates: '/templates',
  settings: '/settings',
  account: '/account',
};

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  projects: 'My Projects',
  characters: 'Characters',
  library: 'Story Library',
  templates: 'Templates',
  settings: 'Settings',
  account: 'Account Settings',
  workspace: 'Project Workspace',
};

const PLACEHOLDER_SECTIONS = {
  characters: {
    icon: Users,
    title: 'Character Sheets',
    description:
      'Consistent character profiles, visual references, and expression sheets will be managed here in an upcoming step.',
  },
  library: {
    icon: BookOpen,
    title: 'Story Library',
    description:
      'Upload and organize your novels, light novels, and chapter manuscripts here before converting them into panels.',
  },
  templates: {
    icon: LayoutTemplate,
    title: 'Panel & Page Templates',
    description:
      'Browse traditional Japanese manga page grids and vertical-scroll manhwa episode layouts.',
  },
  settings: {
    icon: Settings,
    title: 'Studio Settings',
    description:
      'Configure default canvas dimensions, gutter spacing, and export preferences for your studio workspace.',
  },
  account: {
    icon: UserCog,
    title: 'Account Settings',
    description:
      'Manage your creator profile, workspace preferences, and billing details once authentication is connected.',
  },
};

function getActiveNavFromPath(pathname) {
  if (pathname === '/') return 'dashboard';
  if (pathname === '/projects') return 'projects';
  if (pathname.startsWith('/projects/')) return 'workspace';
  if (pathname === '/characters') return 'characters';
  if (pathname === '/library') return 'library';
  if (pathname === '/templates') return 'templates';
  if (pathname === '/settings') return 'settings';
  if (pathname === '/account') return 'account';
  return 'dashboard';
}

function SectionPlaceholder({ sectionKey, onBackToDashboard }) {
  const section = PLACEHOLDER_SECTIONS[sectionKey];
  if (!section) return null;

  const Icon = section.icon;

  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-[#292E39] bg-[#171B24]/60 px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#292E39] bg-[#11141B] text-[#8B5CF6]">
        <Icon className="h-5 w-5" />
      </div>
      <span className="mt-4 rounded border border-[#292E39] bg-[#11141B] px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
        Workspace Module
      </span>
      <h2 className="mt-3 text-xl font-semibold text-[#F5F5F7]">
        {section.title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#9CA3AF]">
        {section.description}
      </p>
      <button
        type="button"
        onClick={onBackToDashboard}
        className="mt-6 inline-flex items-center gap-2 rounded-md border border-[#292E39] bg-[#171B24] px-4 py-2 text-sm font-medium text-[#F5F5F7] transition-colors hover:border-[#3A4150] hover:bg-[#1E2330]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Dashboard</span>
      </button>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const { projects, createProject, updateProject, deleteProject } = useProjects();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalState, setModalState] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const activeNav = getActiveNavFromPath(location.pathname);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) =>
      project.title.toLowerCase().includes(query),
    );
  }, [projects, searchQuery]);

  const handleSelectNav = (navId) => {
    const targetPath = NAV_PATHS[navId] || '/';
    navigate(targetPath);
  };

  const handleOpenCreateModal = (format = 'manga') => {
    setModalState({ mode: 'create', format });
  };

  const handleOpenRenameModal = (project) => {
    setModalState({ mode: 'edit', project });
  };

  const handleCloseModal = () => {
    setModalState(null);
  };

  const handleConfirmDelete = (projectId) => {
    deleteProject(projectId);
    setProjectToDelete(null);

    if (location.pathname === `/projects/${projectId}`) {
      navigate('/');
    }
  };

  const currentTitle = PAGE_TITLES[activeNav] || 'Dashboard';

  return (
    <div className="flex min-h-screen bg-[#0D0F14] text-[#F5F5F7]">
      <Sidebar
        activeNav={activeNav === 'workspace' ? 'projects' : activeNav}
        onSelectNav={handleSelectNav}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={currentTitle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenModal={handleOpenCreateModal}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  projects={filteredProjects}
                  totalProjectsCount={projects.length}
                  searchQuery={searchQuery}
                  onClearSearch={() => setSearchQuery('')}
                  onOpenModal={handleOpenCreateModal}
                  onRenameProject={handleOpenRenameModal}
                  onDeleteProject={setProjectToDelete}
                />
              }
            />

            <Route
              path="/projects"
              element={
                <section className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold tracking-tight text-[#F5F5F7]">
                        All Projects
                      </h2>
                      <p className="mt-1 text-sm text-[#9CA3AF]">
                        Manage your manga and manhwa studio projects.
                      </p>
                    </div>
                    <span className="rounded border border-[#292E39] bg-[#171B24] px-2.5 py-1 text-xs font-medium text-[#9CA3AF]">
                      {filteredProjects.length}{' '}
                      {filteredProjects.length === 1 ? 'project' : 'projects'}
                    </span>
                  </div>

                  {filteredProjects.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredProjects.map((project) => (
                        <ProjectCard
                          key={project.id}
                          project={project}
                          onRename={handleOpenRenameModal}
                          onDelete={setProjectToDelete}
                        />
                      ))}
                    </div>
                  ) : (
                    <ProjectsEmptyState
                      isFiltered={
                        Boolean(searchQuery.trim()) && projects.length > 0
                      }
                      searchQuery={searchQuery}
                      onClearSearch={() => setSearchQuery('')}
                      onOpenModal={handleOpenCreateModal}
                    />
                  )}
                </section>
              }
            />

            <Route
              path="/projects/:projectId"
              element={
                <ProjectWorkspace
                  projects={projects}
                  onRenameProject={handleOpenRenameModal}
                  onDeleteProject={setProjectToDelete}
                  onUpdateProject={updateProject}
                />
              }
            />

            <Route
              path="/characters"
              element={
                <section className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold tracking-tight text-[#F5F5F7]">
                        Character Bibles
                      </h2>
                      <p className="mt-1 text-sm text-[#9CA3AF]">
                        Select a project to open its Character Bible, manage character sheets, and upload reference images.
                      </p>
                    </div>
                  </div>

                  {projects.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {projects.map((project) => {
                        const chars = getCharacterBible(project.id);
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() =>
                              navigate(`/projects/${project.id}?tab=characters`)
                            }
                            className="flex flex-col justify-between rounded-lg border border-[#292E39] bg-[#171B24] p-5 text-left transition-colors hover:border-[#8B5CF6]/50"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded border border-[#292E39] bg-[#11141B] px-2 py-0.5 text-[11px] font-medium uppercase text-[#9CA3AF]">
                                  {project.format}
                                </span>
                                <span className="text-xs text-[#C4B5FD]">
                                  {chars.length}{' '}
                                  {chars.length === 1 ? 'character' : 'characters'}
                                </span>
                              </div>
                              <h3 className="text-base font-semibold text-[#F5F5F7]">
                                {project.title}
                              </h3>
                            </div>
                            <p className="mt-4 text-xs font-medium text-[#8B5CF6]">
                              Open Character Bible →
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <SectionPlaceholder
                      sectionKey="characters"
                      onBackToDashboard={() => navigate('/')}
                    />
                  )}
                </section>
              }
            />

            <Route
              path="/library"
              element={
                <SectionPlaceholder
                  sectionKey="library"
                  onBackToDashboard={() => navigate('/')}
                />
              }
            />

            <Route
              path="/templates"
              element={
                <SectionPlaceholder
                  sectionKey="templates"
                  onBackToDashboard={() => navigate('/')}
                />
              }
            />

            <Route
              path="/settings"
              element={
                <SectionPlaceholder
                  sectionKey="settings"
                  onBackToDashboard={() => navigate('/')}
                />
              }
            />

            <Route
              path="/account"
              element={
                <SectionPlaceholder
                  sectionKey="account"
                  onBackToDashboard={() => navigate('/')}
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {modalState && (
        <CreateProjectModal
          initialFormat={modalState.format || 'manga'}
          projectToEdit={modalState.mode === 'edit' ? modalState.project : null}
          existingProjects={projects}
          onClose={handleCloseModal}
          onCreateProject={createProject}
          onUpdateProject={updateProject}
        />
      )}

      {projectToDelete && (
        <ConfirmDeleteModal
          project={projectToDelete}
          onClose={() => setProjectToDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
