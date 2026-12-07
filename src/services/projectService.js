import { deleteStoryByProjectId } from './storyService.js';
import { deleteAnalysisByProjectId } from './analysisService.js';
import { deleteCharacterBibleByProjectId } from './characterBibleService.js';
import { deleteStoryboardByProjectId } from './storyboardService.js';
import { deleteArtworkByProjectId } from './imageGenerationService.js';

const STORAGE_KEY = 'panelforge_projects';

const VALID_FORMATS = new Set(['manga', 'manhwa']);
const VALID_STATUSES = new Set(['draft', 'in-progress']);

export function generateProjectId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `proj-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  return fallback;
}

export function normalizeProject(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!id || !title) return null;

  const rawFormat =
    typeof raw.format === 'string' ? raw.format.trim().toLowerCase() : '';
  const format = VALID_FORMATS.has(rawFormat) ? rawFormat : 'manga';

  const rawStatus =
    typeof raw.status === 'string' ? raw.status.trim().toLowerCase() : '';
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : 'draft';

  const now = new Date().toISOString();
  const createdAt = normalizeTimestamp(raw.createdAt, now);
  const updatedAt = normalizeTimestamp(raw.updatedAt, createdAt);

  return {
    id,
    title,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    format,
    coverImage: typeof raw.coverImage === 'string' ? raw.coverImage.trim() : '',
    status,
    createdAt,
    updatedAt,
  };
}

export function sortProjectsByUpdated(projects) {
  return [...projects].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

export function getProjects() {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const normalized = parsed
      .map(normalizeProject)
      .filter((project) => project !== null);

    return sortProjectsByUpdated(normalized);
  } catch {
    return [];
  }
}

export function saveProjects(projects) {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function getProjectById(id) {
  if (!id) return null;
  const projects = getProjects();
  return projects.find((project) => project.id === id) || null;
}

export function createProject({
  title,
  description = '',
  format = 'manga',
  coverImage = '',
}) {
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    throw new Error('Project title cannot be empty.');
  }

  const normalizedFormat =
    typeof format === 'string' && VALID_FORMATS.has(format.toLowerCase())
      ? format.toLowerCase()
      : 'manga';

  const existing = getProjects();
  const now = new Date().toISOString();

  const newProject = {
    id: generateProjectId(),
    title: trimmedTitle,
    description: typeof description === 'string' ? description.trim() : '',
    format: normalizedFormat,
    coverImage: typeof coverImage === 'string' ? coverImage.trim() : '',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };

  const nextProjects = sortProjectsByUpdated([newProject, ...existing]);
  saveProjects(nextProjects);

  return {
    project: newProject,
    projects: nextProjects,
  };
}

export function updateProject(id, updates) {
  const existing = getProjects();
  const targetIndex = existing.findIndex((project) => project.id === id);

  if (targetIndex === -1) {
    return {
      project: null,
      projects: existing,
    };
  }

  const current = existing[targetIndex];
  const nextTitle =
    typeof updates.title === 'string' ? updates.title.trim() : current.title;

  if (!nextTitle) {
    throw new Error('Project title cannot be empty.');
  }

  const nextFormat =
    typeof updates.format === 'string' &&
    VALID_FORMATS.has(updates.format.toLowerCase())
      ? updates.format.toLowerCase()
      : current.format;

  const nextStatus =
    typeof updates.status === 'string' &&
    VALID_STATUSES.has(updates.status.toLowerCase())
      ? updates.status.toLowerCase()
      : current.status;

  const updatedProject = {
    ...current,
    title: nextTitle,
    description:
      typeof updates.description === 'string'
        ? updates.description.trim()
        : current.description,
    format: nextFormat,
    status: nextStatus,
    coverImage:
      typeof updates.coverImage === 'string'
        ? updates.coverImage.trim()
        : current.coverImage,
    updatedAt: new Date().toISOString(),
  };

  const nextProjects = sortProjectsByUpdated(
    existing.map((project) =>
      project.id === id ? updatedProject : project,
    ),
  );

  saveProjects(nextProjects);

  return {
    project: updatedProject,
    projects: nextProjects,
  };
}

export function deleteProject(id) {
  const existing = getProjects();
  const nextProjects = existing.filter((project) => project.id !== id);
  saveProjects(nextProjects);
  deleteStoryByProjectId(id);
  deleteAnalysisByProjectId(id);
  deleteCharacterBibleByProjectId(id);
  deleteStoryboardByProjectId(id);
  deleteArtworkByProjectId(id);
  return nextProjects;
}

export function formatRelativeDate(timestamp) {
  const timeMs = Date.parse(timestamp);
  if (Number.isNaN(timeMs)) return 'Recently';

  const diffSeconds = Math.floor((Date.now() - timeMs) / 1000);
  if (diffSeconds < 45) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;

  return new Date(timeMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export { STORAGE_KEY };
