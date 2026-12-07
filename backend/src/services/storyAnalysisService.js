import {
  ANALYSIS_RESPONSE_JSON_SCHEMA,
  chapterAnalysisOutputSchema,
} from '../schemas/analysisSchema.js';
import { splitChapterIntoChunks } from '../utils/textChunker.js';
import {
  AiProviderError,
  generateStructuredJsonWithGemini,
} from './geminiService.js';

const ANALYSIS_VERSION = 1;
const MAX_VALIDATION_RETRIES = 1;
const CONFIDENCE_RANK = { low: 1, medium: 2, high: 3 };

const SYSTEM_INSTRUCTION = `You are a strict literary story analyst for PanelForge, a manga and manhwa adaptation studio.
Your ONLY job is to extract structured information from the author's existing manuscript.

CRITICAL RULES:
1. The uploaded text is the sole source of truth. NEVER invent characters, physical appearances, hair/eye colors, clothing, locations, events, or dialogue.
2. If an attribute (gender, age, physical appearance, hair color/style, eye color, clothing, weather, time of day) is NOT stated or clearly established in the text, output "not specified".
3. Clearly distinguish explicit facts stated in the text ("explicit") from reasonable narrative interpretations ("interpretation").
4. Never create duplicate character entries for aliases, titles, or nicknames belonging to the same character.
5. Divide the chapter into continuous visual narrative scenes (do NOT create a new scene for every single paragraph). Keep scenes and events in strict chronological order.
6. Preserve exact original dialogue wording and punctuation verbatim. Never invent or paraphrase dialogue.
7. Return ONLY valid JSON matching the required schema.`;

function buildChunkPrompt({
  chapter,
  chunk,
  knownCharacters,
  validationFeedback,
}) {
  const knownCharactersText =
    knownCharacters.length > 0
      ? knownCharacters
          .map((c) =>
            c.aliases?.length
              ? `- ${c.name} (aliases: ${c.aliases.join(', ')})`
              : `- ${c.name}`,
          )
          .join('\n')
      : 'None identified yet.';

  const chunkHeader =
    chunk.totalChunks > 1
      ? `Chunk ${chunk.index + 1} of ${chunk.totalChunks} (character offsets ${chunk.startOffset}-${chunk.endOffset} of full chapter)`
      : `Full chapter (${chunk.text.length} characters)`;

  const retryNote = validationFeedback
    ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Fix these exact issues:\n${validationFeedback}\n`
    : '';

  return `Analyze the following chapter excerpt and return structured JSON.

Chapter ID: ${chapter.id}
Chapter Title: ${chapter.title}
Segment: ${chunkHeader}

Known Characters So Far (reuse exact primary names if they appear here; do not create duplicates for aliases):
${knownCharactersText}
${retryNote}
For scene startPosition and endPosition, provide integer character offsets within the excerpt below (0 to ${chunk.text.length}).
For every character, location, scene, event, and dialogue, include a verbatim sourcePassage or sourceReference quote from the excerpt.

--- STORY EXCERPT START ---
${chunk.text}
--- STORY EXCERPT END ---`;
}

function parseAiJson(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleaned);
}

function normalizeKey(value) {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replace(/\s+/g, ' ')
    : '';
}

function pickSpecifiedValue(current, incoming) {
  const currNorm = normalizeKey(current);
  const incNorm = normalizeKey(incoming);

  if (!incNorm || incNorm === 'not specified') {
    return current && currNorm ? current : 'not specified';
  }
  if (!currNorm || currNorm === 'not specified') {
    return incoming.trim();
  }
  if (incoming.trim().length > current.trim().length && !current.includes(incoming)) {
    return `${current}; ${incoming}`;
  }
  return current;
}

function mergeUniqueStrings(existing, incoming) {
  const seen = new Set(existing.map(normalizeKey));
  const result = [...existing];
  for (const item of incoming || []) {
    const norm = normalizeKey(item);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push(item.trim());
    }
  }
  return result;
}

function mergeUniqueTraits(existing, incoming) {
  const seen = new Set(existing.map((t) => normalizeKey(t.trait)));
  const result = [...existing];
  for (const item of incoming || []) {
    const norm = normalizeKey(item.trait);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push({
        trait: item.trait.trim(),
        basis: item.basis || 'interpretation',
      });
    }
  }
  return result;
}

function mergeUniqueRelationships(existing, incoming) {
  const seen = new Set(
    existing.map(
      (r) => `${normalizeKey(r.characterName)}::${normalizeKey(r.relationship)}`,
    ),
  );
  const result = [...existing];
  for (const item of incoming || []) {
    const key = `${normalizeKey(item.characterName)}::${normalizeKey(
      item.relationship,
    )}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

function findMatchingCharacterIndex(mergedCharacters, incomingChar) {
  const incomingNames = new Set(
    [incomingChar.name, ...(incomingChar.aliases || [])]
      .map(normalizeKey)
      .filter(Boolean),
  );

  return mergedCharacters.findIndex((existing) => {
    const existingNames = [existing.name, ...(existing.aliases || [])]
      .map(normalizeKey)
      .filter(Boolean);
    return existingNames.some((name) => incomingNames.has(name));
  });
}

function mergeCharacterRecord(existing, incoming) {
  const aliases = mergeUniqueStrings(existing.aliases, [
    ...(incoming.name && normalizeKey(incoming.name) !== normalizeKey(existing.name)
      ? [incoming.name]
      : []),
    ...(incoming.aliases || []),
  ]).filter((alias) => normalizeKey(alias) !== normalizeKey(existing.name));

  const nextConfidence =
    (CONFIDENCE_RANK[incoming.confidenceLevel] || 0) >
    (CONFIDENCE_RANK[existing.confidenceLevel] || 0)
      ? incoming.confidenceLevel
      : existing.confidenceLevel;

  const mergedSource =
    existing.sourcePassage.includes(incoming.sourcePassage)
      ? existing.sourcePassage
      : `${existing.sourcePassage}\n...\n${incoming.sourcePassage}`;

  return {
    ...existing,
    aliases,
    gender: pickSpecifiedValue(existing.gender, incoming.gender),
    age: pickSpecifiedValue(existing.age, incoming.age),
    physicalAppearance: pickSpecifiedValue(
      existing.physicalAppearance,
      incoming.physicalAppearance,
    ),
    hairColorAndStyle: pickSpecifiedValue(
      existing.hairColorAndStyle,
      incoming.hairColorAndStyle,
    ),
    eyeColor: pickSpecifiedValue(existing.eyeColor, incoming.eyeColor),
    clothing: pickSpecifiedValue(existing.clothing, incoming.clothing),
    personalityTraits: mergeUniqueTraits(
      existing.personalityTraits,
      incoming.personalityTraits,
    ),
    abilitiesAndPowers: mergeUniqueStrings(
      existing.abilitiesAndPowers,
      incoming.abilitiesAndPowers,
    ),
    relationships: mergeUniqueRelationships(
      existing.relationships,
      incoming.relationships,
    ),
    roleInStory: pickSpecifiedValue(existing.roleInStory, incoming.roleInStory),
    roleBasis:
      existing.roleBasis === 'explicit' || incoming.roleBasis === 'explicit'
        ? 'explicit'
        : 'interpretation',
    firstAppearance:
      existing.firstAppearance !== 'not specified'
        ? existing.firstAppearance
        : incoming.firstAppearance,
    explicitFacts: mergeUniqueStrings(
      existing.explicitFacts,
      incoming.explicitFacts,
    ),
    interpretations: mergeUniqueStrings(
      existing.interpretations,
      incoming.interpretations,
    ),
    sourcePassage: mergedSource,
    confidenceLevel: nextConfidence,
  };
}

function mergeLocationRecord(existing, incoming) {
  const mergedSource =
    existing.sourcePassage.includes(incoming.sourcePassage)
      ? existing.sourcePassage
      : `${existing.sourcePassage}\n...\n${incoming.sourcePassage}`;

  return {
    ...existing,
    description: pickSpecifiedValue(existing.description, incoming.description),
    environment: pickSpecifiedValue(existing.environment, incoming.environment),
    weather: pickSpecifiedValue(existing.weather, incoming.weather),
    timeOfDay: pickSpecifiedValue(existing.timeOfDay, incoming.timeOfDay),
    importantObjects: mergeUniqueStrings(
      existing.importantObjects,
      incoming.importantObjects,
    ),
    atmosphereAndMood: pickSpecifiedValue(
      existing.atmosphereAndMood,
      incoming.atmosphereAndMood,
    ),
    moodBasis:
      existing.moodBasis === 'explicit' || incoming.moodBasis === 'explicit'
        ? 'explicit'
        : 'interpretation',
    charactersPresent: mergeUniqueStrings(
      existing.charactersPresent,
      incoming.charactersPresent,
    ),
    sourcePassage: mergedSource,
  };
}

export function mergeChunkResults({ chapter, chunkOutputs }) {
  const characters = [];
  const locations = [];
  const scenes = [];
  const events = [];
  const dialogues = [];

  for (const { chunk, analysis } of chunkOutputs) {
    // 1. Merge characters without creating duplicates for aliases
    for (const incomingChar of analysis.characters) {
      const matchIndex = findMatchingCharacterIndex(characters, incomingChar);
      if (matchIndex >= 0) {
        characters[matchIndex] = mergeCharacterRecord(
          characters[matchIndex],
          incomingChar,
        );
      } else {
        characters.push({
          ...incomingChar,
          id: incomingChar.id || `char-${characters.length + 1}`,
        });
      }
    }

    // 2. Merge locations
    for (const incomingLoc of analysis.locations) {
      const matchIndex = locations.findIndex(
        (loc) => normalizeKey(loc.name) === normalizeKey(incomingLoc.name),
      );
      if (matchIndex >= 0) {
        locations[matchIndex] = mergeLocationRecord(
          locations[matchIndex],
          incomingLoc,
        );
      } else {
        locations.push({
          ...incomingLoc,
          id: incomingLoc.id || `loc-${locations.length + 1}`,
        });
      }
    }

    // 3. Scenes in chronological order with global chapter offsets
    const sceneIdMap = new Map();
    for (const scene of analysis.scenes) {
      const globalSceneId = `scene-${scenes.length + 1}`;
      sceneIdMap.set(scene.sceneId, globalSceneId);

      const startPos = Math.min(
        chapter.content.length,
        Math.max(0, chunk.startOffset + scene.startPosition),
      );
      const endPos = Math.min(
        chapter.content.length,
        Math.max(startPos, chunk.startOffset + scene.endPosition),
      );

      scenes.push({
        ...scene,
        sceneId: globalSceneId,
        chapterId: chapter.id,
        startPosition: startPos,
        endPosition: endPos,
      });
    }

    // 4. Events in chronological order
    for (const event of analysis.events) {
      events.push({
        ...event,
        id: event.id || `event-${events.length + 1}`,
        order: events.length + 1,
      });
    }

    // 5. Dialogues in chronological order with preserved verbatim text
    for (const item of analysis.dialogues) {
      const mappedSceneId =
        sceneIdMap.get(item.sceneId) ||
        (scenes.length > 0 ? scenes[scenes.length - 1].sceneId : 'not specified');

      dialogues.push({
        ...item,
        id: item.id || `dlg-${dialogues.length + 1}`,
        chapterId: chapter.id,
        sceneId: mappedSceneId,
      });
    }
  }

  return {
    chapterId: chapter.id,
    characters,
    locations,
    scenes,
    events,
    dialogues,
    analysisStatus: 'completed',
  };
}

async function analyzeSingleChunkWithRetry({
  chapter,
  chunk,
  knownCharacters,
  providerClient,
}) {
  let validationFeedback = '';
  let lastError = null;
  let lastMeta = { model: 'unknown', provider: 'gemini' };

  for (let attempt = 0; attempt <= MAX_VALIDATION_RETRIES; attempt += 1) {
    const prompt = buildChunkPrompt({
      chapter,
      chunk,
      knownCharacters,
      validationFeedback,
    });

    const response = await providerClient.generateStructuredJson({
      systemInstruction: SYSTEM_INSTRUCTION,
      prompt,
      responseJsonSchema: ANALYSIS_RESPONSE_JSON_SCHEMA,
    });

    lastMeta = {
      model: response.model,
      provider: response.provider,
    };

    let parsedJson;
    try {
      parsedJson = parseAiJson(response.rawText);
    } catch (parseError) {
      validationFeedback = `Invalid JSON syntax: ${parseError.message}`;
      lastError = new AiProviderError(
        `AI returned invalid JSON (${parseError.message}).`,
        502,
        'INVALID_AI_JSON',
      );
      continue;
    }

    const validation = chapterAnalysisOutputSchema.safeParse({
      ...parsedJson,
      chapterId: chapter.id,
      analysisStatus: 'completed',
    });

    if (!validation.success) {
      const issues = validation.error.issues
        .slice(0, 6)
        .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; ');
      validationFeedback = `Schema validation errors: ${issues}`;
      lastError = new AiProviderError(
        `AI response failed structured validation: ${issues}`,
        502,
        'INVALID_AI_SCHEMA',
      );
      continue;
    }

    return {
      analysis: validation.data,
      ...lastMeta,
    };
  }

  throw lastError;
}

export async function analyzeChapter(
  { projectId, storyId, chapter, existingCharacters = [] },
  providerClient = { generateStructuredJson: generateStructuredJsonWithGemini },
) {
  const chunks = splitChapterIntoChunks(chapter.content);
  if (chunks.length === 0) {
    throw new AiProviderError(
      'Chapter content cannot be empty.',
      400,
      'EMPTY_CHAPTER',
    );
  }

  const runningKnownCharacters = existingCharacters.map((c) => ({
    name: c.name,
    aliases: c.aliases || [],
  }));

  const chunkOutputs = [];
  let modelUsed = 'unknown';
  let providerUsed = 'gemini';

  for (const chunk of chunks) {
    const result = await analyzeSingleChunkWithRetry({
      chapter,
      chunk,
      knownCharacters: runningKnownCharacters,
      providerClient,
    });

    modelUsed = result.model;
    providerUsed = result.provider;

    for (const char of result.analysis.characters) {
      const existingIdx = findMatchingCharacterIndex(
        runningKnownCharacters,
        char,
      );
      if (existingIdx >= 0) {
        runningKnownCharacters[existingIdx].aliases = mergeUniqueStrings(
          runningKnownCharacters[existingIdx].aliases,
          [char.name, ...(char.aliases || [])],
        );
      } else {
        runningKnownCharacters.push({
          name: char.name,
          aliases: char.aliases || [],
        });
      }
    }

    chunkOutputs.push({ chunk, analysis: result.analysis });
  }

  const merged = mergeChunkResults({ chapter, chunkOutputs });

  return {
    projectId,
    storyId,
    ...merged,
    chapterTitle: chapter.title,
    model: modelUsed,
    provider: providerUsed,
    analyzedAt: new Date().toISOString(),
    analysisVersion: ANALYSIS_VERSION,
    chunksProcessed: chunks.length,
  };
}
