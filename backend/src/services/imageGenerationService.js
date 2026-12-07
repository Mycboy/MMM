import crypto from 'node:crypto';
import { getImageProvider } from '../providers/image/index.js';
import { saveGeneratedImage } from '../storage/imageStorageService.js';
import { buildPanelImagePrompt } from './imagePromptBuilder.js';

export async function executePanelArtworkGeneration(
  {
    projectId,
    storyId,
    format,
    panel,
    previousPanelTransition = '',
    characterBible = [],
    referenceImages = [],
    settings = {},
  },
  providerOverride = null,
) {
  const provider = providerOverride || getImageProvider();

  const {
    promptVersion,
    prompt,
    characterIds,
    consistencyWarnings,
  } = buildPanelImagePrompt({
    format,
    panel,
    characterBible,
    artDirection: settings.artDirection || {},
    previousPanelTransition,
    referenceImages: settings.useReferenceImages ? referenceImages : [],
  });

  const aspectRatio =
    settings.aspectRatio || settings.artDirection?.aspectRatio || '3:4';
  const imageSize =
    settings.quality || settings.artDirection?.imageQuality || '1K';
  const variationsCount = Math.min(
    3,
    Math.max(1, Number(settings.variationsPerPanel) || 1),
  );

  const usableRefs =
    settings.useReferenceImages && referenceImages.length > 0
      ? referenceImages
      : [];

  const createdVersions = [];

  for (let v = 0; v < variationsCount; v += 1) {
    const providerResult =
      usableRefs.length > 0
        ? await provider.generateWithReferences({
            prompt,
            referenceImages: usableRefs,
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
      panelId: panel.panelId,
      buffer: firstImg.buffer,
      mimeType: firstImg.mimeType,
    });

    createdVersions.push({
      versionId: `ver_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      projectId,
      storyId,
      chapterId: panel.chapterId,
      sceneId: panel.sceneId,
      panelId: panel.panelId,
      characterIds,
      referenceImageIds: usableRefs.map((r) => r.imageId),
      promptVersion,
      promptPreview: prompt,
      provider: providerResult.provider,
      model: providerResult.model,
      settings: {
        aspectRatio,
        quality: imageSize,
        useReferenceImages: Boolean(settings.useReferenceImages),
        artDirection: settings.artDirection || {},
      },
      status: 'completed',
      imageId: stored.imageId,
      fileName: stored.fileName,
      imageUrl: stored.imageUrl,
      mimeType: stored.mimeType,
      size: stored.size,
      warnings: consistencyWarnings,
      createdAt: new Date().toISOString(),
    });
  }

  return createdVersions;
}
