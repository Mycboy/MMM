const ANALYSIS_KEY_PREFIX = 'panelforge_analysis_';
const ANALYSIS_VERSION = 1;

const API_BASE_URL =
  import.meta?.env?.VITE_API_BASE_URL ||
  (import.meta?.env?.DEV ? '' : 'http://localhost:5000');

export class AnalysisError extends Error {
  constructor(message, code = 'ANALYSIS_ERROR', status = 500) {
    super(message);
    this.name = 'AnalysisError';
    this.code = code;
    this.status = status;
  }
}

function getStorageKey(projectId) {
  return `${ANALYSIS_KEY_PREFIX}${projectId}`;
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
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

export async function checkAnalysisHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/analysis/health`, {
      method: 'GET',
    });
    if (!response.ok) {
      return { reachable: false, configured: false, model: null };
    }
    const data = await response.json();
    return {
      reachable: true,
      configured: Boolean(data?.ai?.configured),
      model: data?.ai?.model || null,
      provider: data?.ai?.provider || 'gemini',
    };
  } catch {
    return { reachable: false, configured: false, model: null };
  }
}

export async function analyzeChapterRequest({
  projectId,
  storyId,
  chapter,
  existingCharacters = [],
}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/analysis/chapter`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        projectId,
        storyId,
        chapter: {
          id: chapter.id,
          title: chapter.title,
          content: chapter.content,
          order: chapter.order,
        },
        existingCharacters: existingCharacters.map((c) => ({
          name: c.name,
          aliases: c.aliases || [],
        })),
      }),
    });
  } catch {
    throw new AnalysisError(
      'Unable to connect to the PanelForge analysis backend. Make sure the backend server is running on port 5000.',
      'BACKEND_UNREACHABLE',
      503,
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new AnalysisError(
      'Received an invalid response from the analysis server.',
      'INVALID_SERVER_RESPONSE',
      response.status,
    );
  }

  if (!response.ok) {
    throw new AnalysisError(
      data?.error || 'Story analysis failed.',
      data?.code || 'ANALYSIS_FAILED',
      response.status,
    );
  }

  if (!data?.analysis) {
    throw new AnalysisError(
      'Analysis response did not contain analysis results.',
      'MISSING_ANALYSIS_DATA',
      502,
    );
  }

  return data.analysis;
}

export function getProjectAnalysis(projectId, expectedStoryId) {
  if (!projectId) return null;
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(getStorageKey(projectId));
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.projectId !== projectId) return null;
    if (expectedStoryId && parsed.storyId !== expectedStoryId) return null;

    return {
      projectId: parsed.projectId,
      storyId: parsed.storyId,
      analysisVersion: parsed.analysisVersion || ANALYSIS_VERSION,
      provider: parsed.provider || 'gemini',
      model: parsed.model || 'unknown',
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      chapters:
        parsed.chapters && typeof parsed.chapters === 'object'
          ? parsed.chapters
          : {},
    };
  } catch {
    return null;
  }
}

export function saveProjectAnalysis(analysisRecord) {
  if (!analysisRecord?.projectId) {
    throw new AnalysisError('Project ID is required to save analysis.');
  }

  const storage = getStorage();
  if (!storage) {
    throw new AnalysisError(
      'Browser localStorage is unavailable.',
      'STORAGE_UNAVAILABLE',
    );
  }

  const payload = {
    ...analysisRecord,
    analysisVersion: analysisRecord.analysisVersion || ANALYSIS_VERSION,
    updatedAt: new Date().toISOString(),
  };

  try {
    storage.setItem(getStorageKey(analysisRecord.projectId), JSON.stringify(payload));
    return payload;
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new AnalysisError(
        'Analysis results exceed browser localStorage capacity. Remove unused project stories or analyses and try again.',
        'QUOTA_EXCEEDED',
      );
    }
    throw new AnalysisError('Failed to save analysis to localStorage.');
  }
}

export function saveChapterAnalysisToStorage(projectId, storyId, chapterAnalysis) {
  const existing = getProjectAnalysis(projectId, storyId) || {
    projectId,
    storyId,
    analysisVersion: ANALYSIS_VERSION,
    provider: chapterAnalysis.provider || 'gemini',
    model: chapterAnalysis.model || 'unknown',
    chapters: {},
  };

  const nextRecord = {
    ...existing,
    provider: chapterAnalysis.provider || existing.provider,
    model: chapterAnalysis.model || existing.model,
    chapters: {
      ...existing.chapters,
      [chapterAnalysis.chapterId]: chapterAnalysis,
    },
  };

  return saveProjectAnalysis(nextRecord);
}

export function deleteAnalysisByProjectId(projectId) {
  if (!projectId) return;
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(getStorageKey(projectId));
  } catch {
    // Ignore storage removal errors
  }
}

function normalizeName(value) {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replace(/\s+/g, ' ')
    : '';
}

function mergeCharacterAcrossChapters(existing, incoming, chapterMeta) {
  const seenAliases = new Set(
    [existing.name, ...(existing.aliases || [])].map(normalizeName),
  );
  const nextAliases = [...(existing.aliases || [])];
  for (const candidate of [incoming.name, ...(incoming.aliases || [])]) {
    const norm = normalizeName(candidate);
    if (norm && !seenAliases.has(norm)) {
      seenAliases.add(norm);
      nextAliases.push(candidate);
    }
  }

  const pickVal = (curr, inc) =>
    curr && curr !== 'not specified' ? curr : inc || 'not specified';

  const mergeList = (a = [], b = []) => {
    const seen = new Set(a.map(normalizeName));
    const res = [...a];
    for (const item of b) {
      const norm = normalizeName(item);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        res.push(item);
      }
    }
    return res;
  };

  const mergeTraits = (a = [], b = []) => {
    const seen = new Set(a.map((t) => normalizeName(t.trait)));
    const res = [...a];
    for (const item of b) {
      const norm = normalizeName(item.trait);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        res.push(item);
      }
    }
    return res;
  };

  const mergeRels = (a = [], b = []) => {
    const seen = new Set(
      a.map((r) => `${normalizeName(r.characterName)}::${normalizeName(r.relationship)}`),
    );
    const res = [...a];
    for (const item of b) {
      const key = `${normalizeName(item.characterName)}::${normalizeName(
        item.relationship,
      )}`;
      if (!seen.has(key)) {
        seen.add(key);
        res.push(item);
      }
    }
    return res;
  };

  return {
    ...existing,
    aliases: nextAliases,
    gender: pickVal(existing.gender, incoming.gender),
    age: pickVal(existing.age, incoming.age),
    physicalAppearance: pickVal(
      existing.physicalAppearance,
      incoming.physicalAppearance,
    ),
    hairColorAndStyle: pickVal(
      existing.hairColorAndStyle,
      incoming.hairColorAndStyle,
    ),
    eyeColor: pickVal(existing.eyeColor, incoming.eyeColor),
    clothing: pickVal(existing.clothing, incoming.clothing),
    personalityTraits: mergeTraits(
      existing.personalityTraits,
      incoming.personalityTraits,
    ),
    abilitiesAndPowers: mergeList(
      existing.abilitiesAndPowers,
      incoming.abilitiesAndPowers,
    ),
    relationships: mergeRels(existing.relationships, incoming.relationships),
    roleInStory: pickVal(existing.roleInStory, incoming.roleInStory),
    explicitFacts: mergeList(existing.explicitFacts, incoming.explicitFacts),
    interpretations: mergeList(
      existing.interpretations,
      incoming.interpretations,
    ),
    sourceRefs: [
      ...(existing.sourceRefs || []),
      {
        chapterId: chapterMeta.chapterId,
        chapterTitle: chapterMeta.chapterTitle,
        charId: incoming.id,
      },
    ],
  };
}

export function buildAnalysisView(analysisRecord, storyChapters, scopeId = 'all') {
  if (!analysisRecord?.chapters) {
    return {
      characters: [],
      locations: [],
      scenes: [],
      events: [],
      dialogues: [],
      analyzedChapterCount: 0,
    };
  }

  const orderedChapters =
    scopeId === 'all'
      ? storyChapters
      : storyChapters.filter((c) => c.id === scopeId);

  const characters = [];
  const locations = [];
  const scenes = [];
  const events = [];
  const dialogues = [];
  let analyzedChapterCount = 0;

  for (const chapter of orderedChapters) {
    const chAnalysis = analysisRecord.chapters[chapter.id];
    if (!chAnalysis) continue;
    analyzedChapterCount += 1;

    const chapterMeta = {
      chapterId: chapter.id,
      chapterTitle: chapter.title,
    };

    for (const char of chAnalysis.characters || []) {
      const incomingNames = new Set(
        [char.name, ...(char.aliases || [])].map(normalizeName).filter(Boolean),
      );

      const matchIdx = characters.findIndex((existing) => {
        const existingNames = [existing.name, ...(existing.aliases || [])]
          .map(normalizeName)
          .filter(Boolean);
        return existingNames.some((n) => incomingNames.has(n));
      });

      if (matchIdx >= 0 && scopeId === 'all') {
        characters[matchIdx] = mergeCharacterAcrossChapters(
          characters[matchIdx],
          char,
          chapterMeta,
        );
      } else {
        characters.push({
          ...char,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          sourceRefs: [
            {
              chapterId: chapter.id,
              chapterTitle: chapter.title,
              charId: char.id,
            },
          ],
        });
      }
    }

    for (const loc of chAnalysis.locations || []) {
      locations.push({
        ...loc,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      });
    }

    for (const scene of chAnalysis.scenes || []) {
      scenes.push({
        ...scene,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      });
    }

    for (const event of chAnalysis.events || []) {
      events.push({
        ...event,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      });
    }

    for (const dlg of chAnalysis.dialogues || []) {
      dialogues.push({
        ...dlg,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      });
    }
  }

  return {
    characters,
    locations,
    scenes,
    events,
    dialogues,
    analyzedChapterCount,
  };
}

export { ANALYSIS_KEY_PREFIX };
