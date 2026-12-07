import {
  SCENE_STORYBOARD_JSON_SCHEMA,
  SINGLE_PANEL_JSON_SCHEMA,
  sceneStoryboardOutputSchema,
  storyboardPanelSchema,
} from '../schemas/storyboardSchema.js';
import {
  AiProviderError,
  generateStructuredJsonWithGemini,
} from './geminiService.js';

const MAX_VALIDATION_RETRIES = 1;

const STORYBOARD_SYSTEM_INSTRUCTION = `You are a master manga/manhwa storyboard director for PanelForge.
Your task is to translate an analyzed story scene into a detailed, sequential visual panel plan grounded strictly in the author's original manuscript.

MANDATORY STORY FIDELITY RULES:
1. Follow the original story's exact event order. NEVER invent new events, new characters, or new outcomes.
2. NEVER change character relationships or the meaning of narration.
3. Preserve ALL spoken dialogue verbatim (exact wording and punctuation). Do NOT rewrite dialogue to sound more dramatic.
4. If a speaker cannot be identified confidently from the text, set speakerCharacterId to "unresolved" and speakerName to "Unresolved". Do NOT guess.
5. Never contradict established story facts or Character Bible attributes. Use "Not established" for missing visual details rather than inventing them.
6. Every panel must cite its verbatim sourcePassage and sourceReference from the scene excerpt.

CINEMATIC LANGUAGE & RHYTHM:
- Purposefully vary shot types across: extreme wide shot, wide shot, full-body shot, medium shot, close-up, extreme close-up, over-the-shoulder shot, low-angle shot, high-angle shot, bird's-eye view, dutch angle, pov shot.
- Use establishing shots, character introductions, reaction shots, action shots, emotional beats, dialogue exchanges, location transitions, and climactic moments.
- Avoid repeating the same shotType and cameraAngle across consecutive panels; create a clear rhythm between wide, medium, and close-up framing.

Return ONLY valid JSON matching the required schema.`;

function formatInstructionsForProject(format) {
  if (format === 'manhwa') {
    return `FORMAT RULES — MANHWA (Korean Webtoon):
- Vertical scrolling reading format (top-to-bottom continuous flow).
- Full-color visual direction (specify color mood, lighting, and atmosphere).
- Pacing designed for mobile vertical scrolling: include vertical spacing cues, vertical reveals, and dramatic pauses in composition/transitionToNext.`;
  }

  return `FORMAT RULES — MANGA (Japanese Print):
- Right-to-left reading order and panel flow.
- Black-and-white ink & screentone visual direction (high-contrast shadows, linework, screentones).
- Page-oriented composition with varied panel emphasis and clear right-to-left visual flow between panels.`;
}

function buildSettingsInstructions(settings) {
  return `ADAPTATION SETTINGS (these affect visual framing and pacing ONLY—they NEVER authorize altering plot, dialogue meaning, or event outcomes):
- Visual Detail Level: ${settings.detail}
- Panel Density: ${settings.density} (low = fewer, consolidated beats; medium = standard pacing; high = granular beat-by-beat breakdown)
- Visual Emphasis: ${settings.emphasis}
- Dialogue Handling: ${settings.dialogueHandling} (${
    settings.dialogueHandling === 'prioritize-important'
      ? 'include all plot-critical & character-defining dialogue verbatim; if any minor filler line is omitted, document it in omissionsNote'
      : 'preserve all spoken dialogue lines verbatim across the panels'
  })`;
}

function extractSceneExcerpt(chapterContent, scene) {
  if (
    typeof chapterContent === 'string' &&
    scene.endPosition > scene.startPosition &&
    scene.endPosition <= chapterContent.length
  ) {
    const slice = chapterContent.slice(scene.startPosition, scene.endPosition).trim();
    if (slice) return slice;
  }
  return scene.sourcePassage;
}

function formatCharacterBibleContext(characterBible) {
  if (!characterBible || characterBible.length === 0) {
    return 'No Character Bible profiles created yet. Use "unresolved" for characterId when unknown.';
  }

  return characterBible
    .map((c) => {
      const aliases = c.aliases?.length ? ` (aliases: ${c.aliases.join(', ')})` : '';
      const visual = [
        c.visualIdentity?.face && `face: ${c.visualIdentity.face}`,
        c.visualIdentity?.eyes && `eyes: ${c.visualIdentity.eyes}`,
        c.visualIdentity?.hair && `hair: ${c.visualIdentity.hair}`,
        c.visualIdentity?.body && `body: ${c.visualIdentity.body}`,
        c.visualIdentity?.distinctiveFeatures?.length &&
          `features: ${c.visualIdentity.distinctiveFeatures.join('; ')}`,
      ]
        .filter(Boolean)
        .join(' | ');
      const outfit = c.defaultOutfit?.description || 'Not established';
      return `- ID: ${c.characterId} | Name: ${c.canonicalName}${aliases} | Approved: ${Boolean(
        c.approved,
      )} | Visual: ${visual || 'Not established'} | Default Outfit: ${outfit}`;
    })
    .join('\n');
}

function normalizeKey(value) {
  return typeof value === 'string'
    ? value.trim().toLowerCase().replace(/\s+/g, ' ')
    : '';
}

function resolveCharacterFromBible(nameOrId, characterBible) {
  const norm = normalizeKey(nameOrId);
  if (!norm || norm === 'unresolved' || norm === 'narrator' || norm === 'sfx') {
    return null;
  }

  return (
    characterBible.find(
      (c) =>
        normalizeKey(c.characterId) === norm ||
        normalizeKey(c.canonicalName) === norm ||
        (c.aliases || []).some((alias) => normalizeKey(alias) === norm),
    ) || null
  );
}

function normalizeGeneratedPanel({
  panel,
  scene,
  chapter,
  sequenceNumber,
  characterBible,
  preservePanelId,
}) {
  const panelId =
    preservePanelId || `panel_${scene.sceneId}_${sequenceNumber}`;

  const normalizedCharacters = (panel.charactersPresent || []).map((ref) => {
    const matched =
      resolveCharacterFromBible(ref.characterId, characterBible) ||
      resolveCharacterFromBible(ref.canonicalName, characterBible);

    if (matched) {
      return {
        ...ref,
        characterId: matched.characterId,
        canonicalName: matched.canonicalName,
        approved: Boolean(matched.approved),
      };
    }

    return {
      ...ref,
      characterId: 'unresolved',
      approved: false,
    };
  });

  const normalizedDialogueItems = (panel.dialogueItems || []).map((item, idx) => {
    const matched =
      resolveCharacterFromBible(item.speakerCharacterId, characterBible) ||
      resolveCharacterFromBible(item.speakerName, characterBible);

    const isNarration = item.bubbleType === 'narration box';
    const isSfx = item.bubbleType === 'sound effect';

    let speakerCharacterId = 'unresolved';
    let speakerName = item.speakerName || 'Unresolved';

    if (isNarration) {
      speakerCharacterId = 'narrator';
      speakerName = 'Narrator';
    } else if (isSfx) {
      speakerCharacterId = 'sfx';
      speakerName = 'SFX';
    } else if (matched) {
      speakerCharacterId = matched.characterId;
      speakerName = matched.canonicalName;
    }

    return {
      ...item,
      id: item.id || `${panelId}_dlg_${idx + 1}`,
      panelId,
      speakerCharacterId,
      speakerName,
    };
  });

  const dialogueStrings = normalizedDialogueItems
    .filter(
      (d) =>
        d.bubbleType !== 'narration box' && d.bubbleType !== 'sound effect',
    )
    .map((d) => `${d.speakerName}: "${d.text}"`);

  const narrationStrings = normalizedDialogueItems
    .filter((d) => d.bubbleType === 'narration box')
    .map((d) => d.text);

  const sfxStrings = normalizedDialogueItems
    .filter((d) => d.bubbleType === 'sound effect')
    .map((d) => d.text);

  return {
    ...panel,
    panelId,
    sceneId: scene.sceneId,
    chapterId: chapter.id,
    sequenceNumber,
    charactersPresent: normalizedCharacters,
    characterActions:
      panel.characterActions?.length > 0
        ? panel.characterActions
        : normalizedCharacters.map((c) => `${c.canonicalName}: ${c.action}`),
    facialExpressions:
      panel.facialExpressions?.length > 0
        ? panel.facialExpressions
        : normalizedCharacters.map(
            (c) => `${c.canonicalName}: ${c.facialExpression}`,
          ),
    bodyPoses:
      panel.bodyPoses?.length > 0
        ? panel.bodyPoses
        : normalizedCharacters.map((c) => `${c.canonicalName}: ${c.bodyPose}`),
    dialogueItems: normalizedDialogueItems,
    dialogue:
      dialogueStrings.length > 0 ? dialogueStrings : panel.dialogue || [],
    narration:
      narrationStrings.length > 0 ? narrationStrings : panel.narration || [],
    soundEffects:
      sfxStrings.length > 0 ? sfxStrings : panel.soundEffects || [],
  };
}

function parseJsonResponse(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function generateSceneStoryboard(
  {
    projectId,
    storyId,
    format,
    chapter,
    scene,
    sceneEvents = [],
    sceneDialogues = [],
    characterBible = [],
    settings,
  },
  providerClient = { generateStructuredJson: generateStructuredJsonWithGemini },
) {
  const sceneExcerpt = extractSceneExcerpt(chapter.content, scene);
  const characterContext = formatCharacterBibleContext(characterBible);

  const eventsContext =
    sceneEvents.length > 0
      ? sceneEvents
          .map((e, i) => `${i + 1}. ${e.description} (Source: ${e.sourceReference})`)
          .join('\n')
      : (scene.events || []).map((e, i) => `${i + 1}. ${e}`).join('\n') ||
        'Follow chronological beats directly from the scene excerpt.';

  const dialoguesContext =
    sceneDialogues.length > 0
      ? sceneDialogues
          .map((d) => `- ${d.speaker}: "${d.dialogue}"`)
          .join('\n')
      : 'Extract any verbatim dialogue directly from the scene excerpt.';

  let validationFeedback = '';
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_VALIDATION_RETRIES; attempt += 1) {
    const retryNote = validationFeedback
      ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Fix these exact issues:\n${validationFeedback}\n`
      : '';

    const prompt = `Generate a sequential panel-by-panel storyboard for the following scene.

Project ID: ${projectId}
Story ID: ${storyId}
Chapter ID: ${chapter.id}
Chapter Title: ${chapter.title}
Scene ID: ${scene.sceneId}
Scene Title: ${scene.sceneTitle}
Location: ${scene.location} | Time: ${scene.time} | Environment: ${scene.environment}
Emotional Tone: ${scene.emotionalTone}

${formatInstructionsForProject(format)}

${buildSettingsInstructions(settings)}

CHARACTER BIBLE (use canonical characterId and approved flag; do NOT duplicate permanent visual descriptions inside panels):
${characterContext}

CHRONOLOGICAL EVENTS IN SCENE:
${eventsContext}

DIALOGUE IDENTIFIED IN SCENE:
${dialoguesContext}
${retryNote}
--- SCENE EXCERPT (${chapter.title}, offsets ${scene.startPosition}-${scene.endPosition}) ---
${sceneExcerpt}
--- END SCENE EXCERPT ---`;

    const response = await providerClient.generateStructuredJson({
      systemInstruction: STORYBOARD_SYSTEM_INSTRUCTION,
      prompt,
      responseJsonSchema: SCENE_STORYBOARD_JSON_SCHEMA,
    });

    let parsed;
    try {
      parsed = parseJsonResponse(response.rawText);
    } catch (err) {
      validationFeedback = `Invalid JSON syntax: ${err.message}`;
      lastError = new AiProviderError(
        `AI returned invalid storyboard JSON (${err.message}).`,
        502,
        'INVALID_STORYBOARD_JSON',
      );
      continue;
    }

    const validation = sceneStoryboardOutputSchema.safeParse({
      ...parsed,
      sceneId: scene.sceneId,
      chapterId: chapter.id,
      format,
      generationStatus: 'completed',
    });

    if (!validation.success) {
      const issues = validation.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
        .join('; ');
      validationFeedback = `Schema validation errors: ${issues}`;
      lastError = new AiProviderError(
        `AI storyboard output failed validation: ${issues}`,
        502,
        'INVALID_STORYBOARD_SCHEMA',
      );
      continue;
    }

    const normalizedPanels = validation.data.panels.map((panel, index) =>
      normalizeGeneratedPanel({
        panel: { ...panel, generationStatus: 'generated' },
        scene,
        chapter,
        sequenceNumber: index + 1,
        characterBible,
      }),
    );

    return {
      projectId,
      storyId,
      sceneId: scene.sceneId,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      sceneTitle: scene.sceneTitle,
      format,
      panels: normalizedPanels,
      omissionsNote: validation.data.omissionsNote,
      generationStatus: 'completed',
      model: response.model,
      provider: response.provider,
      generatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  throw lastError;
}

export async function regenerateSinglePanel(
  {
    format,
    chapter,
    scene,
    characterBible = [],
    settings,
    targetPanel,
    instruction = '',
  },
  providerClient = { generateStructuredJson: generateStructuredJsonWithGemini },
) {
  const sceneExcerpt = extractSceneExcerpt(chapter.content, scene);
  const characterContext = formatCharacterBibleContext(characterBible);

  let validationFeedback = '';
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_VALIDATION_RETRIES; attempt += 1) {
    const retryNote = validationFeedback
      ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Fix these exact issues:\n${validationFeedback}\n`
      : '';

    const prompt = `Regenerate the visual direction, shot framing, camera angle, and composition for this SINGLE storyboard panel while strictly preserving its story event, verbatim dialogue, and source passage.

Chapter: ${chapter.title} (${chapter.id})
Scene: ${scene.sceneTitle} (${scene.sceneId})
Target Panel ID: ${targetPanel.panelId}
Sequence Number: ${targetPanel.sequenceNumber}

${formatInstructionsForProject(format)}

${buildSettingsInstructions(settings)}

CHARACTER BIBLE:
${characterContext}

EXISTING PANEL TO REFINE:
${JSON.stringify(targetPanel, null, 2)}

${instruction ? `USER REFINEMENT NOTE: ${instruction}\n` : ''}${retryNote}
--- SCENE EXCERPT ---
${sceneExcerpt}
--- END SCENE EXCERPT ---`;

    const response = await providerClient.generateStructuredJson({
      systemInstruction: STORYBOARD_SYSTEM_INSTRUCTION,
      prompt,
      responseJsonSchema: SINGLE_PANEL_JSON_SCHEMA,
    });

    let parsed;
    try {
      parsed = parseJsonResponse(response.rawText);
    } catch (err) {
      validationFeedback = `Invalid JSON syntax: ${err.message}`;
      lastError = new AiProviderError(
        `AI returned invalid panel JSON (${err.message}).`,
        502,
        'INVALID_PANEL_JSON',
      );
      continue;
    }

    const validation = storyboardPanelSchema.safeParse({
      ...parsed,
      panelId: targetPanel.panelId,
      sceneId: scene.sceneId,
      chapterId: chapter.id,
      sequenceNumber: targetPanel.sequenceNumber,
      generationStatus: 'regenerated',
    });

    if (!validation.success) {
      const issues = validation.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
        .join('; ');
      validationFeedback = `Schema validation errors: ${issues}`;
      lastError = new AiProviderError(
        `AI panel output failed validation: ${issues}`,
        502,
        'INVALID_PANEL_SCHEMA',
      );
      continue;
    }

    const normalizedPanel = normalizeGeneratedPanel({
      panel: { ...validation.data, generationStatus: 'regenerated' },
      scene,
      chapter,
      sequenceNumber: targetPanel.sequenceNumber,
      characterBible,
      preservePanelId: targetPanel.panelId,
    });

    return {
      panel: normalizedPanel,
      model: response.model,
      provider: response.provider,
      regeneratedAt: new Date().toISOString(),
    };
  }

  throw lastError;
}
