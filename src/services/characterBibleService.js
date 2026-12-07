import { buildAnalysisView } from './analysisService.js';
import {
  deleteReferenceImageBlob,
  deleteReferenceImagesByCharacter,
  deleteReferenceImagesByProject,
} from './referenceImageStorage.js';

const BIBLE_KEY_PREFIX = 'panelforge_character_bible_';
const BIBLE_VERSION = 1;

export const NOT_ESTABLISHED = 'Not established';

export const APPROVAL_STATUSES = {
  DRAFT: 'draft',
  NEEDS_REVIEW: 'needs_review',
  APPROVED: 'approved',
};

export const REFERENCE_IMAGE_LABELS = [
  'Initial Design',
  'Front View',
  'Side View',
  'Back View',
  'Facial Expression',
  'Outfit Reference',
  'Other',
];

const ARRAY_FIELDS = new Set([
  'aliases',
  'distinctiveFeatures',
  'scarsMarksAccessories',
  'accessories',
  'alternativeOutfits',
  'personalityTraits',
  'behaviourPatterns',
  'strengths',
  'weaknesses',
  'abilitiesAndPowers',
  'motivations',
  'importantEvents',
  'importantDialogue',
  'relationships',
]);

const COMPLETION_KEYS = [
  'canonicalName',
  'roleInStory',
  'faceShape',
  'eyeShapeAndColor',
  'hairColor',
  'hairLengthAndStyle',
  'bodyTypeAndHeight',
  'defaultOutfit',
  'personalityTraits',
];

function getStorageKey(projectId) {
  return `${BIBLE_KEY_PREFIX}${projectId}`;
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

export function generateCharacterId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `char_${crypto.randomUUID()}`;
  }
  return `char_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function generateReferenceImageId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `img_${crypto.randomUUID()}`;
  }
  return `img_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeKey(value) {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replace(/\s+/g, ' ')
    : '';
}

export function isEstablishedValue(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value !== 'string') return false;
  const norm = normalizeKey(value);
  return Boolean(
    norm && norm !== 'not specified' && norm !== 'not established',
  );
}

function normalizeStringFieldValue(value) {
  if (typeof value !== 'string') return NOT_ESTABLISHED;
  const trimmed = value.trim();
  const norm = normalizeKey(trimmed);
  if (!trimmed || norm === 'not specified' || norm === 'not established') {
    return NOT_ESTABLISHED;
  }
  return trimmed;
}

function normalizeArrayFieldValue(value, isRelationship = false) {
  if (!Array.isArray(value)) return [];
  if (isRelationship) {
    const seen = new Set();
    const out = [];
    for (const item of value) {
      if (!item || typeof item !== 'object') continue;
      const charName = String(item.characterName || '').trim();
      const rel = String(item.relationship || '').trim();
      if (!charName || !rel) continue;
      const key = `${normalizeKey(charName)}::${normalizeKey(rel)}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ characterName: charName, relationship: rel });
      }
    }
    return out;
  }

  const seen = new Set();
  const out = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    const norm = normalizeKey(trimmed);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(trimmed);
    }
  }
  return out;
}

function createField(initialValue, source = 'manual', isArray = false) {
  return {
    value: initialValue,
    aiExtractedValue: source === 'ai' ? initialValue : isArray ? [] : null,
    source,
    manuallyEdited: source === 'manual',
    pendingConflict: null,
  };
}

function createEmptyFields(source = 'manual') {
  return {
    canonicalName: createField(NOT_ESTABLISHED, source, false),
    aliases: createField([], source, true),
    gender: createField(NOT_ESTABLISHED, source, false),
    age: createField(NOT_ESTABLISHED, source, false),
    roleInStory: createField(NOT_ESTABLISHED, source, false),
    firstAppearance: createField(NOT_ESTABLISHED, source, false),
    relationships: createField([], source, true),

    faceShape: createField(NOT_ESTABLISHED, source, false),
    skinTone: createField(NOT_ESTABLISHED, source, false),
    eyeShapeAndColor: createField(NOT_ESTABLISHED, source, false),
    hairColor: createField(NOT_ESTABLISHED, source, false),
    hairLengthAndStyle: createField(NOT_ESTABLISHED, source, false),
    bodyTypeAndHeight: createField(NOT_ESTABLISHED, source, false),
    distinctiveFeatures: createField([], source, true),
    scarsMarksAccessories: createField([], source, true),

    defaultOutfit: createField(NOT_ESTABLISHED, source, false),
    upperBodyClothing: createField(NOT_ESTABLISHED, source, false),
    lowerBodyClothing: createField(NOT_ESTABLISHED, source, false),
    footwear: createField(NOT_ESTABLISHED, source, false),
    accessories: createField([], source, true),
    alternativeOutfits: createField([], source, true),

    personalityTraits: createField([], source, true),
    behaviourPatterns: createField([], source, true),
    strengths: createField([], source, true),
    weaknesses: createField([], source, true),
    abilitiesAndPowers: createField([], source, true),
    motivations: createField([], source, true),

    background: createField(NOT_ESTABLISHED, source, false),
    importantEvents: createField([], source, true),
    characterDevelopment: createField(NOT_ESTABLISHED, source, false),
    importantDialogue: createField([], source, true),
  };
}

export function getFieldValue(character, key) {
  const field = character?.fields?.[key];
  if (!field) {
    return ARRAY_FIELDS.has(key) ? [] : NOT_ESTABLISHED;
  }
  return field.value;
}

export function getCharacterCompletion(character) {
  let filled = 0;
  for (const key of COMPLETION_KEYS) {
    const val = getFieldValue(character, key);
    if (isEstablishedValue(val)) {
      filled += 1;
    }
  }
  const total = COMPLETION_KEYS.length;
  const percent = Math.round((filled / total) * 100);
  return {
    filled,
    total,
    percent,
    label: `${filled}/${total} core details`,
  };
}

export function hasPendingConflicts(character) {
  if (!character?.fields) return false;
  return Object.values(character.fields).some((f) => Boolean(f?.pendingConflict));
}

function valuesEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return normalizeKey(String(a ?? '')) === normalizeKey(String(b ?? ''));
}

function normalizeStoredCharacter(raw, projectId) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;

  const baseFields = createEmptyFields('manual');
  const mergedFields = {};

  for (const key of Object.keys(baseFields)) {
    const rawField = raw.fields?.[key];
    const isArray = ARRAY_FIELDS.has(key);
    if (rawField && typeof rawField === 'object') {
      mergedFields[key] = {
        value: isArray
          ? normalizeArrayFieldValue(rawField.value, key === 'relationships')
          : normalizeStringFieldValue(rawField.value),
        aiExtractedValue: isArray
          ? normalizeArrayFieldValue(
              rawField.aiExtractedValue,
              key === 'relationships',
            )
          : rawField.aiExtractedValue ?? null,
        source: rawField.source === 'ai' ? 'ai' : 'manual',
        manuallyEdited: Boolean(rawField.manuallyEdited),
        pendingConflict: rawField.pendingConflict || null,
      };
    } else {
      mergedFields[key] = baseFields[key];
    }
  }

  const canonicalName = normalizeStringFieldValue(
    mergedFields.canonicalName.value,
  );
  if (canonicalName === NOT_ESTABLISHED) return null;

  const approvalStatus = Object.values(APPROVAL_STATUSES).includes(
    raw.approvalStatus,
  )
    ? raw.approvalStatus
    : APPROVAL_STATUSES.DRAFT;

  return {
    id: raw.id,
    projectId: raw.projectId || projectId,
    storyId: raw.storyId || null,
    canonicalName,
    aliases: mergedFields.aliases.value,
    fields: mergedFields,
    appearances: {
      chapters: Array.isArray(raw.appearances?.chapters)
        ? raw.appearances.chapters
        : [],
      scenes: Array.isArray(raw.appearances?.scenes)
        ? raw.appearances.scenes
        : [],
    },
    sourcePassages: Array.isArray(raw.sourcePassages)
      ? raw.sourcePassages
      : [],
    referenceImages: Array.isArray(raw.referenceImages)
      ? raw.referenceImages.map((img) => ({
          ...img,
          approved: img?.approved !== false,
        }))
      : [],
    designVersions: Array.isArray(raw.designVersions)
      ? raw.designVersions
      : [],
    approvedDesignId: raw.approvedDesignId || null,
    approvalStatus,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function getCharacterBible(projectId) {
  if (!projectId) return [];
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(getStorageKey(projectId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed?.characters) ? parsed.characters : [];
    return list
      .map((item) => normalizeStoredCharacter(item, projectId))
      .filter((item) => item !== null);
  } catch {
    return [];
  }
}

export function saveCharacterBible(projectId, characters, storyId = null) {
  if (!projectId) {
    throw new Error('Project ID is required to save Character Bible.');
  }
  const storage = getStorage();
  if (!storage) return characters;

  const payload = {
    version: BIBLE_VERSION,
    projectId,
    storyId,
    updatedAt: new Date().toISOString(),
    characters,
  };

  try {
    storage.setItem(getStorageKey(projectId), JSON.stringify(payload));
    return characters;
  } catch {
    throw new Error(
      'Unable to save Character Bible to browser localStorage. Storage quota may be full.',
    );
  }
}

function mapExtractedCharacterToFieldValues(extractedChar, storyContext) {
  const traits = (extractedChar.personalityTraits || [])
    .map((t) => (typeof t === 'string' ? t : t?.trait))
    .filter(Boolean);

  const relationships = (extractedChar.relationships || [])
    .filter((r) => r?.characterName && r?.relationship)
    .map((r) => ({
      characterName: r.characterName.trim(),
      relationship: r.relationship.trim(),
    }));

  const hairStr = normalizeStringFieldValue(extractedChar.hairColorAndStyle);
  const physicalStr = normalizeStringFieldValue(
    extractedChar.physicalAppearance,
  );
  const clothingStr = normalizeStringFieldValue(extractedChar.clothing);

  return {
    canonicalName: normalizeStringFieldValue(extractedChar.name),
    aliases: normalizeArrayFieldValue(extractedChar.aliases || []),
    gender: normalizeStringFieldValue(extractedChar.gender),
    age: normalizeStringFieldValue(extractedChar.age),
    roleInStory: normalizeStringFieldValue(extractedChar.roleInStory),
    firstAppearance: normalizeStringFieldValue(extractedChar.firstAppearance),
    relationships: normalizeArrayFieldValue(relationships, true),

    faceShape: NOT_ESTABLISHED,
    skinTone: NOT_ESTABLISHED,
    eyeShapeAndColor: normalizeStringFieldValue(extractedChar.eyeColor),
    hairColor: hairStr,
    hairLengthAndStyle: hairStr,
    bodyTypeAndHeight: NOT_ESTABLISHED,
    distinctiveFeatures:
      physicalStr !== NOT_ESTABLISHED ? [physicalStr] : [],
    scarsMarksAccessories: [],

    defaultOutfit: clothingStr,
    upperBodyClothing: NOT_ESTABLISHED,
    lowerBodyClothing: NOT_ESTABLISHED,
    footwear: NOT_ESTABLISHED,
    accessories: [],
    alternativeOutfits: [],

    personalityTraits: normalizeArrayFieldValue(traits),
    behaviourPatterns: [],
    strengths: [],
    weaknesses: [],
    abilitiesAndPowers: normalizeArrayFieldValue(
      extractedChar.abilitiesAndPowers || [],
    ),
    motivations: [],

    background: NOT_ESTABLISHED,
    importantEvents: normalizeArrayFieldValue(storyContext.events),
    characterDevelopment: NOT_ESTABLISHED,
    importantDialogue: normalizeArrayFieldValue(storyContext.dialogues),
  };
}

function collectCharacterStoryContext(extractedChar, aggregatedView) {
  const charNames = new Set(
    [extractedChar.name, ...(extractedChar.aliases || [])]
      .map(normalizeKey)
      .filter(Boolean),
  );

  const matchesList = (list) =>
    (list || []).some((name) => charNames.has(normalizeKey(name)));

  const chaptersSet = new Set();
  if (extractedChar.chapterTitle) chaptersSet.add(extractedChar.chapterTitle);
  for (const ref of extractedChar.sourceRefs || []) {
    if (ref?.chapterTitle) chaptersSet.add(ref.chapterTitle);
  }

  const scenesList = [];
  for (const scene of aggregatedView.scenes || []) {
    if (matchesList(scene.charactersPresent)) {
      if (scene.chapterTitle) chaptersSet.add(scene.chapterTitle);
      scenesList.push(
        `${scene.chapterTitle ? `${scene.chapterTitle} — ` : ''}${scene.sceneTitle}`,
      );
    }
  }

  const eventsList = [];
  for (const ev of aggregatedView.events || []) {
    if (matchesList(ev.charactersInvolved)) {
      eventsList.push(ev.description);
    }
  }

  const dialoguesList = [];
  for (const dlg of aggregatedView.dialogues || []) {
    if (charNames.has(normalizeKey(dlg.speaker))) {
      dialoguesList.push(`"${dlg.dialogue}"`);
    }
  }

  return {
    chapters: Array.from(chaptersSet),
    scenes: Array.from(new Set(scenesList)),
    events: eventsList,
    dialogues: dialoguesList,
  };
}

function findMatchingProfileIndex(profiles, extractedChar) {
  const incomingNames = new Set(
    [extractedChar.name, ...(extractedChar.aliases || [])]
      .map(normalizeKey)
      .filter(Boolean),
  );

  return profiles.findIndex((profile) => {
    const existingNames = [
      profile.canonicalName,
      ...(profile.aliases || []),
      ...(getFieldValue(profile, 'aliases') || []),
    ]
      .map(normalizeKey)
      .filter(Boolean);
    return existingNames.some((n) => incomingNames.has(n));
  });
}

export function syncCharactersFromAnalysis(
  projectId,
  storyId,
  analysisRecord,
  storyChapters = [],
) {
  const existingProfiles = getCharacterBible(projectId);
  if (!analysisRecord?.chapters) {
    return existingProfiles;
  }

  const view = buildAnalysisView(analysisRecord, storyChapters, 'all');
  if (!view.characters || view.characters.length === 0) {
    return existingProfiles;
  }

  const now = new Date().toISOString();
  const nextProfiles = [...existingProfiles];

  for (const extractedChar of view.characters) {
    const context = collectCharacterStoryContext(extractedChar, view);
    const extractedValues = mapExtractedCharacterToFieldValues(
      extractedChar,
      context,
    );
    const matchIndex = findMatchingProfileIndex(nextProfiles, extractedChar);

    if (matchIndex === -1) {
      const fields = createEmptyFields('ai');
      for (const [key, val] of Object.entries(extractedValues)) {
        fields[key] = {
          value: val,
          aiExtractedValue: val,
          source: isEstablishedValue(val) ? 'ai' : 'manual',
          manuallyEdited: false,
          pendingConflict: null,
        };
      }

      nextProfiles.push({
        id: generateCharacterId(),
        projectId,
        storyId: storyId || null,
        canonicalName: extractedValues.canonicalName,
        aliases: extractedValues.aliases,
        fields,
        appearances: {
          chapters: context.chapters,
          scenes: context.scenes,
        },
        sourcePassages: extractedChar.sourcePassage
          ? [extractedChar.sourcePassage]
          : [],
        referenceImages: [],
        designVersions: [],
        approvedDesignId: null,
        approvalStatus: APPROVAL_STATUSES.DRAFT,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      const existing = nextProfiles[matchIndex];
      const nextFields = { ...existing.fields };
      let conflictDetected = false;

      for (const [key, incomingVal] of Object.entries(extractedValues)) {
        const currField = nextFields[key];
        const isProtected =
          currField.manuallyEdited ||
          existing.approvalStatus === APPROVAL_STATUSES.APPROVED;

        if (isProtected) {
          const updatedField = {
            ...currField,
            aiExtractedValue: incomingVal,
          };

          if (
            isEstablishedValue(incomingVal) &&
            isEstablishedValue(currField.value) &&
            !valuesEqual(currField.value, incomingVal)
          ) {
            updatedField.pendingConflict = {
              aiValue: incomingVal,
              detectedAt: now,
            };
            conflictDetected = true;
          }

          nextFields[key] = updatedField;
        } else {
          // Safe to update unedited draft field when incoming value is established
          if (isEstablishedValue(incomingVal)) {
            nextFields[key] = {
              ...currField,
              value: incomingVal,
              aiExtractedValue: incomingVal,
              source: 'ai',
              manuallyEdited: false,
              pendingConflict: null,
            };
          }
        }
      }

      const nextStatus = conflictDetected
        ? APPROVAL_STATUSES.NEEDS_REVIEW
        : existing.approvalStatus;

      const mergedPassages = extractedChar.sourcePassage
        ? Array.from(
            new Set([
              ...(existing.sourcePassages || []),
              extractedChar.sourcePassage,
            ]),
          )
        : existing.sourcePassages || [];

      nextProfiles[matchIndex] = {
        ...existing,
        storyId: storyId || existing.storyId,
        canonicalName: nextFields.canonicalName.value,
        aliases: nextFields.aliases.value,
        fields: nextFields,
        appearances: {
          chapters: Array.from(
            new Set([
              ...(existing.appearances?.chapters || []),
              ...context.chapters,
            ]),
          ),
          scenes: Array.from(
            new Set([
              ...(existing.appearances?.scenes || []),
              ...context.scenes,
            ]),
          ),
        },
        sourcePassages: mergedPassages,
        approvalStatus: nextStatus,
        updatedAt: now,
      };
    }
  }

  return saveCharacterBible(projectId, nextProfiles, storyId);
}

export function createManualCharacter(
  projectId,
  storyId,
  { canonicalName, aliases = [], roleInStory = '', firstAppearance = '' },
) {
  const trimmedName = typeof canonicalName === 'string' ? canonicalName.trim() : '';
  if (!trimmedName) {
    throw new Error('Character name is required.');
  }

  const existing = getCharacterBible(projectId);
  const duplicate = existing.some(
    (c) => normalizeKey(c.canonicalName) === normalizeKey(trimmedName),
  );
  if (duplicate) {
    throw new Error('A character with this name already exists in this project.');
  }

  const now = new Date().toISOString();
  const fields = createEmptyFields('manual');

  fields.canonicalName = createField(trimmedName, 'manual', false);
  fields.aliases = createField(normalizeArrayFieldValue(aliases), 'manual', true);
  fields.roleInStory = createField(
    normalizeStringFieldValue(roleInStory),
    'manual',
    false,
  );
  fields.firstAppearance = createField(
    normalizeStringFieldValue(firstAppearance),
    'manual',
    false,
  );

  const newCharacter = {
    id: generateCharacterId(),
    projectId,
    storyId: storyId || null,
    canonicalName: trimmedName,
    aliases: fields.aliases.value,
    fields,
    appearances: { chapters: [], scenes: [] },
    sourcePassages: [],
    referenceImages: [],
    designVersions: [],
    approvedDesignId: null,
    approvalStatus: APPROVAL_STATUSES.DRAFT,
    createdAt: now,
    updatedAt: now,
  };

  const nextList = [newCharacter, ...existing];
  saveCharacterBible(projectId, nextList, storyId);
  return { character: newCharacter, characters: nextList };
}

export function updateCharacterProfile(projectId, characterId, fieldUpdates) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const now = new Date().toISOString();
  const nextFields = { ...target.fields };

  for (const [key, rawValue] of Object.entries(fieldUpdates)) {
    if (!nextFields[key]) continue;
    const isArray = ARRAY_FIELDS.has(key);
    const normalizedVal = isArray
      ? normalizeArrayFieldValue(rawValue, key === 'relationships')
      : normalizeStringFieldValue(rawValue);

    if (key === 'canonicalName' && normalizedVal === NOT_ESTABLISHED) {
      throw new Error('Canonical name cannot be empty.');
    }

    const prevField = nextFields[key];
    const changed = !valuesEqual(prevField.value, normalizedVal);

    nextFields[key] = {
      ...prevField,
      value: normalizedVal,
      source: changed ? 'manual' : prevField.source,
      manuallyEdited: changed ? true : prevField.manuallyEdited,
      pendingConflict: changed ? null : prevField.pendingConflict,
    };
  }

  const updatedChar = {
    ...target,
    canonicalName: nextFields.canonicalName.value,
    aliases: nextFields.aliases.value,
    fields: nextFields,
    updatedAt: now,
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function resolveFieldConflict(
  projectId,
  characterId,
  fieldKey,
  resolution,
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target || !target.fields[fieldKey]?.pendingConflict) {
    return { character: target || null, characters: existing };
  }

  const prevField = target.fields[fieldKey];
  const conflictAiVal = prevField.pendingConflict.aiValue;

  const updatedField =
    resolution === 'accept_ai'
      ? {
          ...prevField,
          value: conflictAiVal,
          aiExtractedValue: conflictAiVal,
          source: 'ai',
          manuallyEdited: false,
          pendingConflict: null,
        }
      : {
          ...prevField,
          pendingConflict: null,
        };

  const nextFields = {
    ...target.fields,
    [fieldKey]: updatedField,
  };

  const stillHasConflicts = Object.values(nextFields).some((f) =>
    Boolean(f?.pendingConflict),
  );

  const updatedChar = {
    ...target,
    canonicalName: nextFields.canonicalName.value,
    aliases: nextFields.aliases.value,
    fields: nextFields,
    approvalStatus: stillHasConflicts
      ? APPROVAL_STATUSES.NEEDS_REVIEW
      : APPROVAL_STATUSES.DRAFT,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function resetFieldToAiValue(projectId, characterId, fieldKey) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  const field = target?.fields?.[fieldKey];
  if (!target || !field || !isEstablishedValue(field.aiExtractedValue)) {
    return { character: target || null, characters: existing };
  }

  const nextFields = {
    ...target.fields,
    [fieldKey]: {
      ...field,
      value: field.aiExtractedValue,
      source: 'ai',
      manuallyEdited: false,
      pendingConflict: null,
    },
  };

  const updatedChar = {
    ...target,
    canonicalName: nextFields.canonicalName.value,
    aliases: nextFields.aliases.value,
    fields: nextFields,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function setCharacterApproval(projectId, characterId, status) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  if (!Object.values(APPROVAL_STATUSES).includes(status)) {
    throw new Error('Invalid approval status.');
  }

  const updatedChar = {
    ...target,
    approvalStatus: status,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export async function addCharacterReferenceImage(
  projectId,
  characterId,
  { imageId, fileName, mimeType, size, label = 'Front View', notes = '' },
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const isFirst = (target.referenceImages || []).length === 0;
  const metadata = {
    imageId,
    characterId,
    projectId,
    fileName,
    mimeType: mimeType || 'image/png',
    size: size || 0,
    label,
    notes: notes.trim(),
    isPrimary: isFirst,
    approved: true,
    source: 'manual',
    createdAt: new Date().toISOString(),
  };

  const updatedChar = {
    ...target,
    referenceImages: [...(target.referenceImages || []), metadata],
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList, image: metadata };
}

export function updateCharacterReferenceImage(
  projectId,
  characterId,
  imageId,
  updates,
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const nextImages = (target.referenceImages || []).map((img) => {
    if (updates.isPrimary === true) {
      return img.imageId === imageId
        ? { ...img, ...updates, isPrimary: true }
        : { ...img, isPrimary: false };
    }
    return img.imageId === imageId ? { ...img, ...updates } : img;
  });

  const updatedChar = {
    ...target,
    referenceImages: nextImages,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export async function removeCharacterReferenceImage(
  projectId,
  characterId,
  imageId,
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    return { character: null, characters: existing };
  }

  await deleteReferenceImageBlob(imageId);

  const remaining = (target.referenceImages || []).filter(
    (img) => img.imageId !== imageId,
  );

  // Ensure a primary image remains selected if images remain
  const hasPrimary = remaining.some((img) => img.isPrimary);
  const normalizedImages =
    remaining.length > 0 && !hasPrimary
      ? remaining.map((img, idx) => ({ ...img, isPrimary: idx === 0 }))
      : remaining;

  const updatedChar = {
    ...target,
    referenceImages: normalizedImages,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function getMissingCharacterVisualDetails(character) {
  if (!character) return [];
  const checks = [
    { key: 'hairColor', label: 'Hair Colour', importance: 'important' },
    {
      key: 'hairLengthAndStyle',
      label: 'Hair Length & Hairstyle',
      importance: 'important',
    },
    {
      key: 'eyeShapeAndColor',
      label: 'Eye Shape & Colour',
      importance: 'important',
    },
    { key: 'defaultOutfit', label: 'Default Outfit', importance: 'important' },
    { key: 'faceShape', label: 'Face Shape', importance: 'optional' },
    {
      key: 'bodyTypeAndHeight',
      label: 'Body Type & Height',
      importance: 'optional',
    },
    {
      key: 'distinctiveFeatures',
      label: 'Distinctive Features',
      importance: 'optional',
    },
  ];

  return checks.filter((item) => {
    const val = getFieldValue(character, item.key);
    return !isEstablishedValue(val);
  });
}

export function recordGeneratedCharacterDesignVersions(
  projectId,
  characterId,
  incomingVersions = [],
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const normalizedIncoming = (
    Array.isArray(incomingVersions) ? incomingVersions : []
  ).filter((v) => v && v.versionId && v.imageId);

  if (normalizedIncoming.length === 0) {
    return { character: target, characters: existing };
  }

  const prevVersions = Array.isArray(target.designVersions)
    ? target.designVersions
    : [];
  const existingIds = new Set(prevVersions.map((v) => v.versionId));
  const additions = normalizedIncoming.filter(
    (v) => !existingIds.has(v.versionId),
  );

  if (additions.length === 0) {
    return { character: target, characters: existing };
  }

  const nextVersions = [...additions, ...prevVersions];
  const updatedChar = {
    ...target,
    designVersions: nextVersions,
    updatedAt: new Date().toISOString(),
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function approveCharacterDesignVersion(
  projectId,
  characterId,
  versionId,
  { setAsPrimary = false } = {},
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const versions = Array.isArray(target.designVersions)
    ? target.designVersions
    : [];
  const targetVersion = versions.find((v) => v.versionId === versionId);
  if (!targetVersion) {
    throw new Error('Generated design version not found.');
  }

  const now = new Date().toISOString();
  const nextVersions = versions.map((v) =>
    v.versionId === versionId
      ? { ...v, status: 'approved', approvedAt: now }
      : v,
  );

  const prevRefs = Array.isArray(target.referenceImages)
    ? target.referenceImages
    : [];
  const hasExistingPrimary = prevRefs.some(
    (img) => img.isPrimary && img.approved !== false,
  );
  const shouldBePrimary = Boolean(setAsPrimary) || !hasExistingPrimary;

  const refEntry = {
    imageId: targetVersion.imageId,
    characterId,
    projectId,
    fileName: targetVersion.fileName,
    mimeType: targetVersion.mimeType || 'image/png',
    size: targetVersion.size || 0,
    label: targetVersion.label || 'Initial Design',
    imageUrl: targetVersion.imageUrl,
    viewType: targetVersion.viewType,
    versionId: targetVersion.versionId,
    notes: `AI-generated ${targetVersion.label || 'Character Design'} (${targetVersion.model || targetVersion.provider || 'image provider'})`,
    isPrimary: shouldBePrimary,
    approved: true,
    source: 'ai-generated',
    createdAt: targetVersion.createdAt || now,
    approvedAt: now,
  };

  let nextRefs;
  const existingRefIndex = prevRefs.findIndex(
    (img) => img.imageId === targetVersion.imageId,
  );
  if (existingRefIndex >= 0) {
    nextRefs = prevRefs.map((img, idx) => {
      if (idx === existingRefIndex) {
        return {
          ...img,
          ...refEntry,
          isPrimary: shouldBePrimary ? true : Boolean(img.isPrimary),
        };
      }
      return setAsPrimary ? { ...img, isPrimary: false } : img;
    });
  } else {
    nextRefs = prevRefs
      .map((img) => (setAsPrimary ? { ...img, isPrimary: false } : img))
      .concat(refEntry);
  }

  const nextApprovedDesignId =
    targetVersion.viewType === 'initial_design'
      ? targetVersion.versionId
      : target.approvedDesignId || null;

  const updatedChar = {
    ...target,
    designVersions: nextVersions,
    referenceImages: nextRefs,
    approvedDesignId: nextApprovedDesignId,
    updatedAt: now,
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return {
    character: updatedChar,
    characters: nextList,
    approvedVersion: nextVersions.find((v) => v.versionId === versionId),
  };
}

export function rejectCharacterDesignVersion(
  projectId,
  characterId,
  versionId,
) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const versions = Array.isArray(target.designVersions)
    ? target.designVersions
    : [];
  const targetVersion = versions.find((v) => v.versionId === versionId);
  if (!targetVersion) {
    throw new Error('Generated design version not found.');
  }

  const now = new Date().toISOString();
  const nextVersions = versions.map((v) =>
    v.versionId === versionId
      ? { ...v, status: 'rejected', rejectedAt: now }
      : v,
  );

  const remainingRefs = (target.referenceImages || []).filter(
    (img) =>
      img.versionId !== versionId && img.imageId !== targetVersion.imageId,
  );
  const hasPrimary = remainingRefs.some(
    (img) => img.isPrimary && img.approved !== false,
  );
  const normalizedRefs =
    remainingRefs.length > 0 && !hasPrimary
      ? remainingRefs.map((img, idx) => ({ ...img, isPrimary: idx === 0 }))
      : remainingRefs;

  let nextApprovedDesignId = target.approvedDesignId || null;
  if (nextApprovedDesignId === versionId) {
    const fallbackApprovedInitial = nextVersions.find(
      (v) => v.viewType === 'initial_design' && v.status === 'approved',
    );
    nextApprovedDesignId = fallbackApprovedInitial
      ? fallbackApprovedInitial.versionId
      : null;
  }

  const updatedChar = {
    ...target,
    designVersions: nextVersions,
    referenceImages: normalizedRefs,
    approvedDesignId: nextApprovedDesignId,
    updatedAt: now,
  };

  const nextList = existing.map((c) => (c.id === characterId ? updatedChar : c));
  saveCharacterBible(projectId, nextList, target.storyId);
  return { character: updatedChar, characters: nextList };
}

export function setPrimaryApprovedReference(projectId, characterId, imageId) {
  const existing = getCharacterBible(projectId);
  const target = existing.find((c) => c.id === characterId);
  if (!target) {
    throw new Error('Character profile not found.');
  }

  const targetImage = (target.referenceImages || []).find(
    (img) => img.imageId === imageId,
  );
  if (!targetImage) {
    throw new Error('Approved reference image not found.');
  }
  if (targetImage.approved === false) {
    throw new Error(
      'Only an approved reference image can be set as primary.',
    );
  }

  return updateCharacterReferenceImage(projectId, characterId, imageId, {
    isPrimary: true,
    approved: true,
  });
}

export async function deleteCharacterProfile(projectId, characterId) {
  const existing = getCharacterBible(projectId);
  const nextList = existing.filter((c) => c.id !== characterId);
  saveCharacterBible(projectId, nextList);
  await deleteReferenceImagesByCharacter(characterId);
  return nextList;
}

export async function deleteCharacterBibleByProjectId(projectId) {
  if (!projectId) return;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(getStorageKey(projectId));
    } catch {
      // Ignore storage error
    }
  }
  await deleteReferenceImagesByProject(projectId);
}

export function buildCharacterConsistencyData(character) {
  if (!character) return null;

  const faceParts = [
    getFieldValue(character, 'faceShape'),
    getFieldValue(character, 'skinTone'),
  ].filter(isEstablishedValue);

  const hairParts = [
    getFieldValue(character, 'hairColor'),
    getFieldValue(character, 'hairLengthAndStyle'),
  ].filter(isEstablishedValue);
  const uniqueHair = Array.from(new Set(hairParts));

  const bodyParts = [
    getFieldValue(character, 'gender'),
    getFieldValue(character, 'age'),
    getFieldValue(character, 'bodyTypeAndHeight'),
  ].filter(isEstablishedValue);

  const outfitParts = [
    getFieldValue(character, 'defaultOutfit'),
    getFieldValue(character, 'upperBodyClothing'),
    getFieldValue(character, 'lowerBodyClothing'),
    getFieldValue(character, 'footwear'),
  ].filter(isEstablishedValue);

  const distinctiveFeatures = Array.from(
    new Set([
      ...getFieldValue(character, 'distinctiveFeatures'),
      ...getFieldValue(character, 'scarsMarksAccessories'),
    ]),
  );

  return {
    characterId: character.id,
    canonicalName: getFieldValue(character, 'canonicalName'),
    aliases: getFieldValue(character, 'aliases'),
    visualIdentity: {
      face: faceParts.length > 0 ? faceParts.join(', ') : '',
      eyes: isEstablishedValue(getFieldValue(character, 'eyeShapeAndColor'))
        ? getFieldValue(character, 'eyeShapeAndColor')
        : '',
      hair: uniqueHair.join(', '),
      body: bodyParts.join(', '),
      distinctiveFeatures,
    },
    defaultOutfit: {
      description: outfitParts.join('; '),
      accessories: getFieldValue(character, 'accessories'),
    },
    personality: getFieldValue(character, 'personalityTraits'),
    abilities: getFieldValue(character, 'abilitiesAndPowers'),
    relationships: getFieldValue(character, 'relationships'),
    referenceImages: (character.referenceImages || [])
      .filter((img) => img.approved !== false)
      .map((img) => ({
        imageId: img.imageId,
        label: img.label,
        notes: img.notes,
        isPrimary: Boolean(img.isPrimary),
        approved: img.approved !== false,
        imageUrl: img.imageUrl || null,
        source: img.source || 'manual',
      })),
    approved: character.approvalStatus === APPROVAL_STATUSES.APPROVED,
    approvalStatus: character.approvalStatus,
  };
}

export function validateCharacterConsistencyData(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Consistency payload must be an object.'] };
  }
  const errors = [];
  if (!payload.characterId || typeof payload.characterId !== 'string') {
    errors.push('characterId is required.');
  }
  if (!payload.canonicalName || typeof payload.canonicalName !== 'string') {
    errors.push('canonicalName is required.');
  }
  if (!payload.visualIdentity || typeof payload.visualIdentity !== 'object') {
    errors.push('visualIdentity object is required.');
  }
  if (!payload.defaultOutfit || typeof payload.defaultOutfit !== 'object') {
    errors.push('defaultOutfit object is required.');
  }
  if (typeof payload.approved !== 'boolean') {
    errors.push('approved boolean flag is required.');
  }
  return { valid: errors.length === 0, errors };
}

export { BIBLE_KEY_PREFIX };
