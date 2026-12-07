const CHARACTER_PROMPT_VERSION = '1.0.0';

const REFERENCE_NEGATIVE_CONSTRAINTS = [
  'text',
  'labels',
  'titles or character names',
  'annotations or callout lines',
  'watermarks or signatures',
  'decorative frames or borders',
  'speech bubbles',
  'cluttered or busy backgrounds',
  'dramatic moody shadows that obscure visual details',
  'extra limbs or distorted anatomy',
  'multiple different characters',
];

function isEstablished(val) {
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val !== 'string') return false;
  const norm = val.trim().toLowerCase();
  return Boolean(norm && norm !== 'not established' && norm !== 'not specified');
}

export function detectMissingVisualDetails(character) {
  const missing = [];

  if (
    !isEstablished(character.hairColor) &&
    !isEstablished(character.hairLengthAndStyle)
  ) {
    missing.push('Hair colour & hairstyle');
  }
  if (!isEstablished(character.eyeShapeAndColor)) {
    missing.push('Eye shape & colour');
  }
  if (
    !isEstablished(character.faceShape) &&
    !isEstablished(character.bodyTypeAndHeight) &&
    !isEstablished(character.distinctiveFeatures)
  ) {
    missing.push('Facial structure / body proportions');
  }
  if (
    !isEstablished(character.defaultOutfit) &&
    !isEstablished(character.upperBodyClothing)
  ) {
    missing.push('Default clothing / outfit');
  }

  return missing;
}

function formatArtDirectionBlock(format, artDirection) {
  const colorMode =
    artDirection?.colorMode ||
    (format === 'manhwa' ? 'full-color' : 'black-and-white');

  if (format === 'manhwa') {
    return `Korean Manhwa / Webtoon character design sheet. ${
      colorMode === 'black-and-white' || colorMode === 'monochrome-screentone'
        ? `Color mode override: ${colorMode}.`
        : `Full-color digital rendering (${colorMode}) with clean linework.`
    } Style: ${artDirection?.artStyle || 'Korean Webtoon Digital Art'}. Linework: ${
      artDirection?.lineworkDetail || 'clean'
    }.`;
  }

  return `Japanese Manga character design sheet. ${
    colorMode === 'full-color' || colorMode === 'muted-color'
      ? `Color mode override: ${colorMode}.`
      : `Clean black-and-white ink linework (${colorMode}) with subtle screentone shading and zero color.`
  } Style: ${artDirection?.artStyle || 'Traditional Manga Ink'}. Linework: ${
    artDirection?.lineworkDetail || 'balanced'
  }.`;
}

function getViewPoseInstructions(viewType) {
  switch (viewType) {
    case 'front_view':
      return 'Full-body turnaround sheet showing the character in a neutral, straight-on FRONT VIEW standing pose (arms relaxed at sides, facing directly forward).';
    case 'side_view':
      return 'Full-body turnaround sheet showing the character in a neutral SIDE PROFILE VIEW standing pose (facing cleanly to the side, maintaining exact height and proportions).';
    case 'back_view':
      return 'Full-body turnaround sheet showing the character in a neutral BACK VIEW standing pose (facing away, showing back of hairstyle and rear outfit details).';
    case 'expression_sheet':
      return 'Facial expression reference sheet displaying 4 clean bust/head-and-shoulders portraits of the EXACT same character in neutral, calm, surprised, and determined expressions. Keep lighting even and exclude all text labels.';
    case 'outfit_reference':
      return 'Full-body outfit reference sheet showcasing the character standing in a clean neutral pose with clear, unobstructed details of their established garments, layering, footwear, and accessories.';
    case 'initial_design':
    default:
      return 'Initial canonical character concept sheet: clean full-body portrait in a neutral standing pose facing slightly toward the viewer with clear facial, hair, and outfit visibility.';
  }
}

export function buildCharacterReferencePrompt({
  format,
  character,
  viewType,
  artDirection = {},
  hasApprovedBaseReference = false,
}) {
  const missingDetails = detectMissingVisualDetails(character);

  const physicalLines = [
    isEstablished(character.gender) && `Gender: ${character.gender}`,
    isEstablished(character.age) && `Age: ${character.age}`,
    isEstablished(character.faceShape) && `Face shape: ${character.faceShape}`,
    isEstablished(character.skinTone) && `Skin tone: ${character.skinTone}`,
    isEstablished(character.eyeShapeAndColor) &&
      `Eyes: ${character.eyeShapeAndColor}`,
    isEstablished(character.hairColor) && `Hair color: ${character.hairColor}`,
    isEstablished(character.hairLengthAndStyle) &&
      `Hairstyle: ${character.hairLengthAndStyle}`,
    isEstablished(character.bodyTypeAndHeight) &&
      `Body proportions / height: ${character.bodyTypeAndHeight}`,
    character.distinctiveFeatures?.length > 0 &&
      `Distinctive features: ${character.distinctiveFeatures.join(', ')}`,
    character.scarsMarksAccessories?.length > 0 &&
      `Scars / marks: ${character.scarsMarksAccessories.join(', ')}`,
  ].filter(Boolean);

  const outfitLines = [
    isEstablished(character.defaultOutfit) &&
      `Default outfit: ${character.defaultOutfit}`,
    isEstablished(character.upperBodyClothing) &&
      `Upper body: ${character.upperBodyClothing}`,
    isEstablished(character.lowerBodyClothing) &&
      `Lower body: ${character.lowerBodyClothing}`,
    isEstablished(character.footwear) && `Footwear: ${character.footwear}`,
    character.accessories?.length > 0 &&
      `Accessories: ${character.accessories.join(', ')}`,
  ].filter(Boolean);

  const secondaryGuidance = [
    isEstablished(character.roleInStory) &&
      `Story role (subtle presence only): ${character.roleInStory}`,
    character.personalityTraits?.length > 0 &&
      `Personality nuance (subtle demeanor only): ${character.personalityTraits.join(', ')}`,
  ].filter(Boolean);

  const consistencyDirective = hasApprovedBaseReference
    ? `[CONSISTENCY ANCHOR — ATTACHED APPROVED DESIGN]\nMatch the attached approved initial character design EXACTLY: preserve identical facial structure, eye shape/color, hairstyle, hair color, clothing silhouette, and body proportions.`
    : `[IDENTITY FIDELITY]\nDo NOT invent traits that contradict the established profile below. Keep unestablished traits neutral and understated.`;

  const sections = [
    `[ART DIRECTION]\n${formatArtDirectionBlock(format, artDirection)}`,
    `[VIEW & POSE REQUIREMENT]\n${getViewPoseInstructions(viewType)}`,
    consistencyDirective,
    `[CHARACTER PROFILE — ID: ${character.characterId} | NAME: ${character.canonicalName}]\n${
      physicalLines.length > 0
        ? physicalLines.map((l) => `- ${l}`).join('\n')
        : '- Visual traits mostly unestablished; keep design clean, grounded, and simple.'
    }`,
    `[CLOTHING & ACCESSORIES]\n${
      outfitLines.length > 0
        ? outfitLines.map((l) => `- ${l}`).join('\n')
        : '- Simple understated attire consistent with story genre.'
    }`,
  ];

  if (secondaryGuidance.length > 0) {
    sections.push(
      `[SECONDARY CHARACTER GUIDANCE]\n${secondaryGuidance.map((l) => `- ${l}`).join('\n')}`,
    );
  }

  sections.push(
    `[ENVIRONMENT, LIGHTING & STRICT CONSTRAINTS]\n- Background: Solid neutral light-gray/off-white uncluttered studio backdrop.\n- Lighting: Even, consistent neutral studio lighting.\n- Exclude strictly: ${REFERENCE_NEGATIVE_CONSTRAINTS.join(', ')}.`,
  );

  return {
    promptVersion: CHARACTER_PROMPT_VERSION,
    prompt: sections.join('\n\n'),
    missingDetails,
    negativeConstraints: REFERENCE_NEGATIVE_CONSTRAINTS,
  };
}

export { CHARACTER_PROMPT_VERSION, REFERENCE_NEGATIVE_CONSTRAINTS };
