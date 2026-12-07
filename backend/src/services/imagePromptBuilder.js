const PROMPT_VERSION = '1.0.0';

const NEGATIVE_CONSTRAINTS = [
  'dialogue text',
  'speech bubbles',
  'narration boxes',
  'sound-effect lettering',
  'captions or subtitles',
  'panel borders or comic page gutters',
  'watermarks or artist signatures',
  'random floating text',
  'unrequested characters',
  'extra limbs or distorted anatomy',
  'incorrect or mismatched character clothing',
  'inconsistent character hair or eye colors',
];

function formatDirectionRules(format, artDirection) {
  const colorMode = artDirection?.colorMode || (format === 'manhwa' ? 'full-color' : 'black-and-white');

  if (format === 'manhwa') {
    const colorDirective =
      colorMode === 'black-and-white' || colorMode === 'monochrome-screentone'
        ? `Color Mode override: ${colorMode}.`
        : `Full-color Korean webtoon artwork (${colorMode}) with rich digital rendering and cinematic lighting.`;

    return [
      `Format: Korean Manhwa / Webtoon single-panel illustration.`,
      colorDirective,
      `Art Style: ${artDirection?.artStyle || 'Korean Webtoon Digital Painting'}.`,
      `Linework & Detail: ${artDirection?.lineworkDetail || 'balanced'} clean digital linework; ${artDirection?.backgroundDetail || 'detailed'} background detail.`,
      `Character Rendering: ${artDirection?.characterRenderingStyle || 'Clean expressive manhwa cel-shaded linework'}.`,
      `Composition Bias: Vertical storytelling framing suitable for portrait-oriented webtoon reading.`,
    ].join(' ');
  }

  const mangaColorDirective =
    colorMode === 'full-color' || colorMode === 'muted-color'
      ? `User Color Override: ${colorMode}.`
      : `Strict black-and-white Japanese manga ink aesthetic (${colorMode}) with expressive linework, screentones, and cross-hatching. Do NOT introduce color.`;

  return [
    `Format: Japanese Manga single-panel illustration.`,
    mangaColorDirective,
    `Art Style: ${artDirection?.artStyle || 'Traditional Manga Ink & Screentone'}.`,
    `Linework & Detail: ${artDirection?.lineworkDetail || 'balanced'} ink linework; ${artDirection?.backgroundDetail || 'balanced'} background detail.`,
    `Character Rendering: ${artDirection?.characterRenderingStyle || 'Expressive black-and-white manga line art'}.`,
    `Composition Bias: Portrait-oriented Japanese manga panel framing.`,
  ].join(' ');
}

function resolveBibleEntry(charRef, characterBible) {
  return (
    (characterBible || []).find(
      (entry) =>
        entry.characterId === charRef.characterId ||
        entry.canonicalName?.toLowerCase() ===
          charRef.canonicalName?.toLowerCase(),
    ) || null
  );
}

export function buildPanelImagePrompt({
  format,
  panel,
  characterBible = [],
  artDirection = {},
  previousPanelTransition = '',
  referenceImages = [],
}) {
  const consistencyWarnings = [];
  const characterIds = [];
  const characterBlocks = [];

  const refsByCharId = new Map();
  for (const ref of referenceImages || []) {
    if (!refsByCharId.has(ref.characterId)) {
      refsByCharId.set(ref.characterId, []);
    }
    refsByCharId.get(ref.characterId).push(ref);
  }

  (panel.charactersPresent || []).forEach((charRef, idx) => {
    const bibleEntry = resolveBibleEntry(charRef, characterBible);
    const charId = bibleEntry?.characterId || charRef.characterId || 'unresolved';
    if (charId !== 'unresolved') {
      characterIds.push(charId);
    }

    const name = bibleEntry?.canonicalName || charRef.canonicalName;
    const isApproved = Boolean(bibleEntry?.approved ?? charRef.approved);

    if (!isApproved) {
      consistencyWarnings.push(
        `Character "${name}" (${charId}) profile is not yet approved in Character Bible.`,
      );
    }

    const attachedRefs = refsByCharId.get(charId) || [];
    if (attachedRefs.length === 0) {
      consistencyWarnings.push(
        `Character "${name}" (${charId}) has no uploaded reference image; visual consistency relies on Character Bible description only.`,
      );
    }

    const permanentParts = bibleEntry
      ? [
          bibleEntry.visualIdentity?.face &&
            `Face: ${bibleEntry.visualIdentity.face}`,
          bibleEntry.visualIdentity?.eyes &&
            `Eyes: ${bibleEntry.visualIdentity.eyes}`,
          bibleEntry.visualIdentity?.hair &&
            `Hair: ${bibleEntry.visualIdentity.hair}`,
          bibleEntry.visualIdentity?.body &&
            `Body: ${bibleEntry.visualIdentity.body}`,
          bibleEntry.visualIdentity?.distinctiveFeatures?.length &&
            `Distinctive features: ${bibleEntry.visualIdentity.distinctiveFeatures.join(', ')}`,
        ].filter(Boolean)
      : [];

    const outfit =
      charRef.outfitOverride && charRef.outfitOverride !== 'default'
        ? charRef.outfitOverride
        : bibleEntry?.defaultOutfit?.description || 'Not established';

    const refLabels =
      attachedRefs.length > 0
        ? `Attached Reference Views: ${attachedRefs.map((r) => r.label).join(', ')}`
        : 'Attached Reference Views: None (follow text identity strictly)';

    characterBlocks.push(
      `[Character Slot ${idx + 1} | ID: ${charId} | Canonical Name: ${name}]
- Permanent Identity (keep strictly locked to this character only; do not blend with other characters): ${
        permanentParts.length > 0 ? permanentParts.join('; ') : 'Not established'
      }
- Outfit: ${outfit}
- Current Scene Action: ${charRef.action || 'Not established'}
- Facial Expression: ${charRef.facialExpression || 'Not established'}
- Body Pose: ${charRef.bodyPose || 'Not established'}
- ${refLabels}`,
    );
  });

  const sections = [
    `[ART DIRECTION]\n${formatDirectionRules(format, artDirection)}`,
    `[SCENE & STORY BEAT]\n- Event Depicted: ${panel.storyEvent}\n- Visual Scene Direction: ${panel.visualDescription}`,
    `[CAMERA & COMPOSITION]\n- Shot Type: ${panel.shotType}\n- Camera Angle: ${panel.cameraAngle}\n- Composition: ${panel.composition}\n- Aspect Ratio: ${artDirection?.aspectRatio || '3:4'}`,
    `[ENVIRONMENT & LIGHTING]\n- Environment & Background: ${panel.environmentAndBackground}\n- Lighting & Atmosphere: ${panel.lightingAndAtmosphere}`,
  ];

  if (previousPanelTransition) {
    sections.push(
      `[CONTINUITY FROM PREVIOUS PANEL]\n- Maintain spatial, lighting, and costume continuity with previous transition: ${previousPanelTransition}`,
    );
  }

  if (characterBlocks.length > 0) {
    sections.push(`[CHARACTERS IN PANEL]\n${characterBlocks.join('\n\n')}`);
  } else {
    sections.push(
      `[CHARACTERS IN PANEL]\n- Environment/establishing shot with no specific named characters featured.`,
    );
  }

  sections.push(
    `[STRICT NEGATIVE CONSTRAINTS — MUST EXCLUDE]\n- Do NOT render any ${NEGATIVE_CONSTRAINTS.join(', ')}.\n- Output a single clean borderless artwork illustration ready for later lettering.`,
  );

  return {
    promptVersion: PROMPT_VERSION,
    prompt: sections.join('\n\n'),
    negativeConstraints: NEGATIVE_CONSTRAINTS,
    characterIds: Array.from(new Set(characterIds)),
    consistencyWarnings: Array.from(new Set(consistencyWarnings)),
  };
}

export { NEGATIVE_CONSTRAINTS, PROMPT_VERSION };
