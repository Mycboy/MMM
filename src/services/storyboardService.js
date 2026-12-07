import {
  buildCharacterConsistencyData,
  getCharacterBible,
} from './characterBibleService.js';

const STORYBOARD_KEY_PREFIX = 'panelforge_storyboard_';
const STORYBOARD_VERSION = 1;

const API_BASE_URL =
  import.meta?.env?.VITE_API_BASE_URL ||
  (import.meta?.env?.DEV ? '' : 'http://localhost:5000');

export const SHOT_TYPES = [
  'extreme wide shot',
  'wide shot',
  'full-body shot',
  'medium shot',
  'close-up',
  'extreme close-up',
  'over-the-shoulder shot',
  'low-angle shot',
  'high-angle shot',
  "bird's-eye view",
  'dutch angle',
  'pov shot',
];

export const BUBBLE_TYPES = [
  'normal speech',
  'thought',
  'shout',
  'whisper',
  'narration box',
  'sound effect',
];

export const DEFAULT_STORYBOARD_SETTINGS = {
  detail: 'balanced',
  density: 'medium',
  emphasis: 'balanced',
  dialogueHandling: 'preserve-all',
};

export class StoryboardError extends Error {
  constructor(message, code = 'STORYBOARD_ERROR', status = 500) {
    super(message);
    this.name = 'StoryboardError';
    this.code = code;
    this.status = status;
  }
}

function getStorageKey(projectId) {
  return `${STORYBOARD_KEY_PREFIX}${projectId}`;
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

export function generatePanelId(sceneId = 'scene') {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `panel_${sceneId}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `panel_${sceneId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function compileCharacterReferencesForStoryboard(projectId) {
  const profiles = getCharacterBible(projectId);
  return profiles
    .map((profile) => buildCharacterConsistencyData(profile))
    .filter(Boolean);
}

export function compileCharacterVisualPromptSpec(characterRef, bibleEntries) {
  const match = (bibleEntries || []).find(
    (entry) => entry.characterId === characterRef.characterId,
  );

  if (!match) {
    return {
      characterId: characterRef.characterId || 'unresolved',
      canonicalName: characterRef.canonicalName,
      approved: false,
      permanentVisualSummary: 'Not in Character Bible',
      defaultOutfit: 'Not established',
      sceneAction: characterRef.action || 'Not established',
      sceneExpression: characterRef.facialExpression || 'Not established',
      scenePose: characterRef.bodyPose || 'Not established',
      outfitUsed: characterRef.outfitOverride || 'default',
      referenceImageIds: [],
    };
  }

  const visualParts = [
    match.visualIdentity?.face && `Face: ${match.visualIdentity.face}`,
    match.visualIdentity?.eyes && `Eyes: ${match.visualIdentity.eyes}`,
    match.visualIdentity?.hair && `Hair: ${match.visualIdentity.hair}`,
    match.visualIdentity?.body && `Body: ${match.visualIdentity.body}`,
    match.visualIdentity?.distinctiveFeatures?.length &&
      `Features: ${match.visualIdentity.distinctiveFeatures.join(', ')}`,
  ].filter(Boolean);

  return {
    characterId: match.characterId,
    canonicalName: match.canonicalName,
    approved: Boolean(match.approved),
    approvalStatus: match.approvalStatus,
    permanentVisualSummary:
      visualParts.length > 0 ? visualParts.join(' • ') : 'Not established',
    defaultOutfit: match.defaultOutfit?.description || 'Not established',
    sceneAction: characterRef.action || 'Not established',
    sceneExpression: characterRef.facialExpression || 'Not established',
    scenePose: characterRef.bodyPose || 'Not established',
    outfitUsed:
      characterRef.outfitOverride && characterRef.outfitOverride !== 'default'
        ? characterRef.outfitOverride
        : match.defaultOutfit?.description || 'default',
    referenceImageIds: (match.referenceImages || []).map((img) => img.imageId),
  };
}

export async function generateSceneStoryboardRequest({
  projectId,
  storyId,
  format,
  chapter,
  scene,
  sceneEvents = [],
  sceneDialogues = [],
  characterBible = [],
  settings = DEFAULT_STORYBOARD_SETTINGS,
}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/storyboard/scene`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        projectId,
        storyId,
        format,
        chapter: {
          id: chapter.id,
          title: chapter.title,
          content: chapter.content,
        },
        scene,
        sceneEvents,
        sceneDialogues,
        characterBible,
        settings,
      }),
    });
  } catch {
    throw new StoryboardError(
      'Unable to connect to the PanelForge backend server. Ensure the backend is running on port 5000.',
      'BACKEND_UNREACHABLE',
      503,
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new StoryboardError(
      'Received an invalid response from the storyboard server.',
      'INVALID_SERVER_RESPONSE',
      response.status,
    );
  }

  if (!response.ok) {
    throw new StoryboardError(
      data?.error || 'Storyboard generation failed.',
      data?.code || 'STORYBOARD_GENERATION_FAILED',
      response.status,
    );
  }

  if (!data?.storyboard) {
    throw new StoryboardError(
      'Server response did not include storyboard data.',
      'MISSING_STORYBOARD_DATA',
      502,
    );
  }

  return data.storyboard;
}

export async function regeneratePanelRequest({
  projectId,
  storyId,
  format,
  chapter,
  scene,
  characterBible = [],
  settings = DEFAULT_STORYBOARD_SETTINGS,
  targetPanel,
  instruction = '',
}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/storyboard/panel/regenerate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        projectId,
        storyId,
        format,
        chapter: {
          id: chapter.id,
          title: chapter.title,
          content: chapter.content,
        },
        scene,
        characterBible,
        settings,
        targetPanel,
        instruction,
      }),
    });
  } catch {
    throw new StoryboardError(
      'Unable to connect to the PanelForge backend server.',
      'BACKEND_UNREACHABLE',
      503,
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new StoryboardError(
      'Received an invalid response while regenerating panel.',
      'INVALID_SERVER_RESPONSE',
      response.status,
    );
  }

  if (!response.ok || !data?.panel) {
    throw new StoryboardError(
      data?.error || 'Panel regeneration failed.',
      data?.code || 'PANEL_REGENERATION_FAILED',
      response.status,
    );
  }

  return data;
}

export function getProjectStoryboard(projectId, expectedStoryId) {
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
      version: parsed.version || STORYBOARD_VERSION,
      projectId: parsed.projectId,
      storyId: parsed.storyId,
      format: parsed.format || 'manga',
      settings: {
        ...DEFAULT_STORYBOARD_SETTINGS,
        ...(parsed.settings || {}),
      },
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      scenes:
        parsed.scenes && typeof parsed.scenes === 'object'
          ? parsed.scenes
          : {},
    };
  } catch {
    return null;
  }
}

export function saveProjectStoryboard(storyboardRecord) {
  if (!storyboardRecord?.projectId) {
    throw new StoryboardError('Project ID is required to save storyboard.');
  }

  const storage = getStorage();
  if (!storage) {
    throw new StoryboardError(
      'Browser localStorage is unavailable.',
      'STORAGE_UNAVAILABLE',
    );
  }

  const payload = {
    ...storyboardRecord,
    version: storyboardRecord.version || STORYBOARD_VERSION,
    updatedAt: new Date().toISOString(),
  };

  try {
    storage.setItem(
      getStorageKey(storyboardRecord.projectId),
      JSON.stringify(payload),
    );
    return payload;
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new StoryboardError(
        'Storyboard exceeds browser localStorage capacity. Remove unused projects or stories and try again.',
        'QUOTA_EXCEEDED',
      );
    }
    throw new StoryboardError('Failed to save storyboard to localStorage.');
  }
}

export function saveSceneStoryboardToStorage({
  projectId,
  storyId,
  format,
  settings,
  sceneStoryboard,
}) {
  const existing = getProjectStoryboard(projectId, storyId) || {
    version: STORYBOARD_VERSION,
    projectId,
    storyId,
    format,
    settings: settings || DEFAULT_STORYBOARD_SETTINGS,
    scenes: {},
  };

  const nextRecord = {
    ...existing,
    format,
    settings: settings || existing.settings,
    scenes: {
      ...existing.scenes,
      [sceneStoryboard.sceneId]: {
        ...sceneStoryboard,
        updatedAt: new Date().toISOString(),
      },
    },
  };

  return saveProjectStoryboard(nextRecord);
}

export function deleteStoryboardByProjectId(projectId) {
  if (!projectId) return;
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(getStorageKey(projectId));
  } catch {
    // Ignore storage removal errors
  }
}

export function renumberPanels(panels) {
  return panels.map((panel, index) => ({
    ...panel,
    sequenceNumber: index + 1,
  }));
}

export function reorderScenePanels(panels, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= panels.length ||
    toIndex >= panels.length ||
    fromIndex === toIndex
  ) {
    return panels;
  }

  const next = [...panels];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return renumberPanels(next);
}

export function splitPanelInList(panels, panelId) {
  const index = panels.findIndex((p) => p.panelId === panelId);
  if (index === -1) return panels;

  const original = panels[index];
  const secondPanelId = generatePanelId(original.sceneId);

  const originalDialogues = original.dialogueItems || [];
  const splitPoint = Math.ceil(originalDialogues.length / 2);
  const firstDialogues =
    originalDialogues.length > 1
      ? originalDialogues.slice(0, splitPoint)
      : originalDialogues;
  const secondDialogues =
    originalDialogues.length > 1
      ? originalDialogues.slice(splitPoint).map((d) => ({
          ...d,
          panelId: secondPanelId,
        }))
      : [];

  const firstPanel = {
    ...original,
    dialogueItems: firstDialogues,
    dialogue: firstDialogues
      .filter(
        (d) =>
          d.bubbleType !== 'narration box' && d.bubbleType !== 'sound effect',
      )
      .map((d) => `${d.speakerName}: "${d.text}"`),
    narration: firstDialogues
      .filter((d) => d.bubbleType === 'narration box')
      .map((d) => d.text),
    soundEffects: firstDialogues
      .filter((d) => d.bubbleType === 'sound effect')
      .map((d) => d.text),
    generationStatus: 'edited',
  };

  const secondPanel = {
    ...original,
    panelId: secondPanelId,
    storyEvent: `${original.storyEvent} (cont.)`,
    visualDescription: `${original.visualDescription} — Follow-up beat`,
    shotType:
      original.shotType === 'close-up' ? 'medium shot' : 'close-up',
    dialogueItems: secondDialogues,
    dialogue: secondDialogues
      .filter(
        (d) =>
          d.bubbleType !== 'narration box' && d.bubbleType !== 'sound effect',
      )
      .map((d) => `${d.speakerName}: "${d.text}"`),
    narration: secondDialogues
      .filter((d) => d.bubbleType === 'narration box')
      .map((d) => d.text),
    soundEffects: secondDialogues
      .filter((d) => d.bubbleType === 'sound effect')
      .map((d) => d.text),
    generationStatus: 'edited',
  };

  const next = [
    ...panels.slice(0, index),
    firstPanel,
    secondPanel,
    ...panels.slice(index + 1),
  ];

  return renumberPanels(next);
}

export function combineAdjacentPanelsInList(panels, firstPanelId) {
  const index = panels.findIndex((p) => p.panelId === firstPanelId);
  if (index === -1 || index >= panels.length - 1) return panels;

  const first = panels[index];
  const second = panels[index + 1];

  const charMap = new Map();
  for (const ch of [
    ...(first.charactersPresent || []),
    ...(second.charactersPresent || []),
  ]) {
    const key = `${ch.characterId}::${ch.canonicalName.toLowerCase()}`;
    if (!charMap.has(key)) {
      charMap.set(key, ch);
    }
  }

  const combinedDialogues = [
    ...(first.dialogueItems || []),
    ...(second.dialogueItems || []).map((d) => ({
      ...d,
      panelId: first.panelId,
    })),
  ];

  const combinedSource =
    first.sourcePassage === second.sourcePassage
      ? first.sourcePassage
      : `${first.sourcePassage}\n${second.sourcePassage}`;

  const combinedPanel = {
    ...first,
    storyEvent:
      first.storyEvent === second.storyEvent
        ? first.storyEvent
        : `${first.storyEvent}; ${second.storyEvent}`,
    visualDescription: `${first.visualDescription}\n${second.visualDescription}`,
    charactersPresent: Array.from(charMap.values()),
    dialogueItems: combinedDialogues,
    dialogue: combinedDialogues
      .filter(
        (d) =>
          d.bubbleType !== 'narration box' && d.bubbleType !== 'sound effect',
      )
      .map((d) => `${d.speakerName}: "${d.text}"`),
    narration: combinedDialogues
      .filter((d) => d.bubbleType === 'narration box')
      .map((d) => d.text),
    soundEffects: combinedDialogues
      .filter((d) => d.bubbleType === 'sound effect')
      .map((d) => d.text),
    transitionToNext: second.transitionToNext || first.transitionToNext,
    sourcePassage: combinedSource,
    sourceReference:
      first.sourceReference === second.sourceReference
        ? first.sourceReference
        : `${first.sourceReference} + ${second.sourceReference}`,
    generationStatus: 'edited',
  };

  const next = [
    ...panels.slice(0, index),
    combinedPanel,
    ...panels.slice(index + 2),
  ];

  return renumberPanels(next);
}

export function addManualPanelToList(
  panels,
  { sceneId, chapterId, sourcePassage, sourceReference },
) {
  const newPanel = {
    panelId: generatePanelId(sceneId),
    sceneId,
    chapterId,
    sequenceNumber: panels.length + 1,
    storyEvent: 'New manual panel beat',
    visualDescription: 'Describe the visual composition for this panel.',
    charactersPresent: [],
    characterActions: [],
    facialExpressions: [],
    bodyPoses: [],
    environmentAndBackground: 'Not established',
    cameraAngle: 'eye-level',
    shotType: 'medium shot',
    composition: 'Balanced framing',
    lightingAndAtmosphere: 'Not established',
    dialogueItems: [],
    dialogue: [],
    narration: [],
    soundEffects: [],
    transitionToNext: 'Cut to next beat',
    sourcePassage: sourcePassage || 'Manual panel addition',
    sourceReference: sourceReference || 'Manual addition',
    generationStatus: 'edited',
  };

  return renumberPanels([...panels, newPanel]);
}

export function removePanelFromList(panels, panelId) {
  return renumberPanels(panels.filter((p) => p.panelId !== panelId));
}

export { STORYBOARD_KEY_PREFIX };
