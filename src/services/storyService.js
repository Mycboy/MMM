import { countWords, generateChapterId } from '../utils/chapterDetector.js';

const STORY_KEY_PREFIX = 'panelforge_story_';

export class StoryStorageError extends Error {
  constructor(message, code = 'STORAGE_ERROR') {
    super(message);
    this.name = 'StoryStorageError';
    this.code = code;
  }
}

function getStorageKey(projectId) {
  return `${STORY_KEY_PREFIX}${projectId}`;
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function generateStoryId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `story-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isQuotaExceededError(error) {
  if (!error) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function normalizeChapter(raw, index) {
  if (!raw || typeof raw !== 'object') return null;

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : generateChapterId();
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim()
      : `Chapter ${index + 1}`;
  const content = typeof raw.content === 'string' ? raw.content : '';

  return {
    id,
    title,
    content,
    wordCount: countWords(content),
    order: typeof raw.order === 'number' ? raw.order : index,
  };
}

export function calculateTotalWordCount(chapters) {
  if (!Array.isArray(chapters)) return 0;
  return chapters.reduce((sum, chap) => sum + countWords(chap.content || ''), 0);
}

function normalizeStory(raw, expectedProjectId) {
  if (!raw || typeof raw !== 'object') return null;

  const projectId =
    typeof raw.projectId === 'string' ? raw.projectId.trim() : '';
  if (!projectId || (expectedProjectId && projectId !== expectedProjectId)) {
    return null;
  }

  const chapters = Array.isArray(raw.chapters)
    ? raw.chapters
        .map((chap, idx) => normalizeChapter(chap, idx))
        .filter((chap) => chap !== null)
    : [];

  const extractedText =
    typeof raw.extractedText === 'string' ? raw.extractedText : '';

  if (!extractedText && chapters.length === 0) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    storyId:
      typeof raw.storyId === 'string' && raw.storyId.trim()
        ? raw.storyId.trim()
        : generateStoryId(),
    projectId,
    originalFileName:
      typeof raw.originalFileName === 'string' && raw.originalFileName.trim()
        ? raw.originalFileName.trim()
        : 'Untitled Manuscript',
    fileType: typeof raw.fileType === 'string' ? raw.fileType : 'txt',
    extractedText,
    chapters,
    wordCount:
      chapters.length > 0
        ? calculateTotalWordCount(chapters)
        : countWords(extractedText),
    createdAt:
      typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
        ? raw.createdAt
        : now,
    updatedAt:
      typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
        ? raw.updatedAt
        : now,
  };
}

export function getStoryByProjectId(projectId) {
  if (!projectId) return null;
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(getStorageKey(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeStory(parsed, projectId);
  } catch {
    return null;
  }
}

export function saveStory(story) {
  if (!story || !story.projectId) {
    throw new StoryStorageError('Project ID is required to save a story.');
  }

  const storage = getStorage();
  if (!storage) {
    throw new StoryStorageError(
      'Browser localStorage is unavailable in this environment.',
      'STORAGE_UNAVAILABLE',
    );
  }

  const serialized = JSON.stringify(story);

  try {
    storage.setItem(getStorageKey(story.projectId), serialized);
    return story;
  } catch (error) {
    if (isQuotaExceededError(error)) {
      const approxMb = (serialized.length / (1024 * 1024)).toFixed(2);
      throw new StoryStorageError(
        `This document (${approxMb} MB) exceeds your browser's localStorage limit. Try importing a smaller part/volume or removing unused project stories first.`,
        'QUOTA_EXCEEDED',
      );
    }

    throw new StoryStorageError(
      'Unable to save the story to browser localStorage.',
      'STORAGE_ERROR',
    );
  }
}

export function importStoryForProject({
  projectId,
  originalFileName,
  fileType,
  extractedText,
  chapters,
}) {
  if (!projectId) {
    throw new StoryStorageError('Missing target project ID.');
  }

  const now = new Date().toISOString();
  const normalizedChapters = chapters.map((chap, index) => ({
    id: chap.id || generateChapterId(),
    title: chap.title?.trim() || `Chapter ${index + 1}`,
    content: chap.content || '',
    wordCount: countWords(chap.content || ''),
    order: index,
  }));

  const story = {
    storyId: generateStoryId(),
    projectId,
    originalFileName: originalFileName || 'Untitled Manuscript',
    fileType: fileType || 'txt',
    extractedText,
    chapters: normalizedChapters,
    wordCount: calculateTotalWordCount(normalizedChapters),
    createdAt: now,
    updatedAt: now,
  };

  return saveStory(story);
}

export function updateStoryChapters(projectId, nextChapters) {
  const existing = getStoryByProjectId(projectId);
  if (!existing) {
    throw new StoryStorageError('No imported story found for this project.');
  }

  const normalizedChapters = nextChapters.map((chap, index) => ({
    id: chap.id || generateChapterId(),
    title: chap.title?.trim() || `Chapter ${index + 1}`,
    content: typeof chap.content === 'string' ? chap.content : '',
    wordCount: countWords(chap.content || ''),
    order: index,
  }));

  const updatedStory = {
    ...existing,
    chapters: normalizedChapters,
    wordCount: calculateTotalWordCount(normalizedChapters),
    updatedAt: new Date().toISOString(),
  };

  return saveStory(updatedStory);
}

export function deleteStoryByProjectId(projectId) {
  if (!projectId) return;
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(getStorageKey(projectId));
  } catch {
    // Ignore storage removal errors
  }
}

export { STORY_KEY_PREFIX };
