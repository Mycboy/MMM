import crypto from 'node:crypto';
import { getImageProvider } from '../providers/image/index.js';
import { VIEW_TYPE_TO_LABEL } from '../schemas/characterReferenceSchema.js';
import { saveGeneratedImage } from '../storage/imageStorageService.js';
import { buildCharacterReferencePrompt } from './characterReferencePromptBuilder.js';

export async function executeCharacterReferenceGeneration(
  {
    projectId,
    storyId = '',
    format,
    character,
    viewType,
    artDirection = {},
    settings = {},
    approvedBaseReference = null,
  },
  providerOverride = null,
) {
  const provider = providerOverride || getImageProvider();

  if (viewType !== 'initial_design' && !approvedBaseReference?.base64Data) {
    const err = new Error(
      'An approved initial character design is required before generating additional reference views.',
    );
    err.statusCode = 400;
    err.code = 'APPROVED_BASE_DESIGN_REQUIRED';
    throw err;
  }

  const hasBaseRef = Boolean(approvedBaseReference?.base64Data);
  const { promptVersion, prompt, missingDetails } = buildCharacterReferencePrompt({
    format,
    character,
    viewType,
    artDirection,
    hasApprovedBaseReference: hasBaseRef,
  });

  const aspectRatio = settings.aspectRatio || artDirection.aspectRatio || '3:4';
  const imageSize = settings.quality || artDirection.imageQuality || '1K';

  const providerResult = hasBaseRef
    ? await provider.generateWithReferences({
        prompt,
        referenceImages: [
          {
            imageId: approvedBaseReference.imageId,
            characterId: character.characterId,
            canonicalName: character.canonicalName,
            label: approvedBaseReference.label || 'Initial Design',
            notes: 'Approved canonical initial character design',
            mimeType: approvedBaseReference.mimeType || 'image/png',
            base64Data: approvedBaseReference.base64Data,
          },
        ],
        aspectRatio,
        imageSize,
      })
    : await provider.generateImage({
        prompt,
        aspectRatio,
        imageSize,
      });

  const firstImg = providerResult.images?.[0];
  if (!firstImg) {
    throw new Error('Image provider returned no generated image data.');
  }

  const stored = await saveGeneratedImage({
    projectId,
    panelId: character.characterId,
    buffer: firstImg.buffer,
    mimeType: firstImg.mimeType,
  });

  return [
    {
      versionId: `charver_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      projectId,
      storyId,
      characterId: character.characterId,
      viewType,
      label: VIEW_TYPE_TO_LABEL[viewType] || 'Initial Design',
      imageId: stored.imageId,
      fileName: stored.fileName,
      imageUrl: stored.imageUrl,
      mimeType: stored.mimeType,
      size: stored.size,
      provider: providerResult.provider,
      model: providerResult.model,
      promptVersion,
      promptPreview: prompt,
      missingDetails,
      settings: { aspectRatio, quality: imageSize, artDirection },
      baseReferenceImageId: approvedBaseReference?.imageId || null,
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];
}
