import { GoogleGenAI } from '@google/genai';
import {
  ImageProviderError,
  extractReadableProviderError,
} from './imageProviderInterface.js';

export const SUPPORTED_GEMINI_IMAGE_MODELS = new Set([
  'gemini-3.1-flash-image',
  'gemini-3.1-flash-lite-image',
  'gemini-3-pro-image',
  'gemini-2.5-flash-image',
]);

const DEFAULT_GEMINI_IMAGE_MODEL = 'gemini-3.1-flash-image';

const VALID_ASPECT_RATIOS = new Set([
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
]);

const VALID_IMAGE_SIZES = new Set(['512', '1K', '2K', '4K']);

function validateImageModel(model) {
  if (!SUPPORTED_GEMINI_IMAGE_MODELS.has(model)) {
    throw new ImageProviderError(
      `Model "${model}" is not a verified Gemini image-generation model. Supported models: ${Array.from(
        SUPPORTED_GEMINI_IMAGE_MODELS,
      ).join(', ')}.`,
      400,
      'UNSUPPORTED_IMAGE_MODEL',
      false,
    );
  }
}

function normalizeImageConfig({ aspectRatio, imageSize }) {
  const config = {};
  if (aspectRatio && VALID_ASPECT_RATIOS.has(aspectRatio)) {
    config.aspectRatio = aspectRatio;
  }
  if (imageSize && VALID_IMAGE_SIZES.has(imageSize)) {
    config.imageSize = imageSize;
  }
  return config;
}

function extractImagesFromGeminiResponse(response) {
  const candidates = response?.candidates || [];
  const images = [];

  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];
    for (const part of parts) {
      if (part?.inlineData?.data) {
        const mimeType = part.inlineData.mimeType || 'image/png';
        const buffer = Buffer.from(part.inlineData.data, 'base64');
        if (buffer.length > 0) {
          images.push({ buffer, mimeType });
        }
      }
    }
  }

  if (images.length === 0) {
    throw new ImageProviderError(
      'Gemini image provider completed without returning an image payload.',
      502,
      'EMPTY_IMAGE_RESPONSE',
      true,
    );
  }

  return images;
}

export function createGeminiImageProvider({ apiKey, model }) {
  const resolvedModel = model?.trim() || DEFAULT_GEMINI_IMAGE_MODEL;

  const ensureConfigured = () => {
    if (!apiKey) {
      throw new ImageProviderError(
        'IMAGE_API_KEY is missing in backend/.env for gemini-image provider.',
        503,
        'IMAGE_API_KEY_MISSING',
        false,
      );
    }
    validateImageModel(resolvedModel);
  };

  const runGenerateContent = async ({ contents, aspectRatio, imageSize }) => {
    ensureConfigured();
    const ai = new GoogleGenAI({ apiKey });

    try {
      const response = await ai.models.generateContent({
        model: resolvedModel,
        contents,
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: normalizeImageConfig({ aspectRatio, imageSize }),
        },
      });

      return {
        provider: 'gemini-image',
        model: resolvedModel,
        images: extractImagesFromGeminiResponse(response),
      };
    } catch (error) {
      if (error instanceof ImageProviderError) throw error;

      const status =
        typeof error?.status === 'number' && error.status >= 400
          ? error.status
          : 502;
      const retryable = status === 429 || status === 503 || status >= 500;

      throw new ImageProviderError(
        extractReadableProviderError(error),
        status,
        'GEMINI_IMAGE_REQUEST_FAILED',
        retryable,
      );
    }
  };

  return {
    name: 'gemini-image',

    getStatus: () => ({
      provider: 'gemini-image',
      model: resolvedModel,
      configured: Boolean(apiKey) && SUPPORTED_GEMINI_IMAGE_MODELS.has(resolvedModel),
      supportsImageGeneration: true,
      supportsReferenceImages: true,
      supportsJobPolling: false,
      pricingNote:
        'Image generation uses paid/billed Gemini API quota. Refer to Google AI Studio pricing for your active tier.',
      reason: !apiKey
        ? 'IMAGE_API_KEY is not set in backend/.env.'
        : !SUPPORTED_GEMINI_IMAGE_MODELS.has(resolvedModel)
          ? `Unsupported model "${resolvedModel}". Use one of: ${Array.from(SUPPORTED_GEMINI_IMAGE_MODELS).join(', ')}.`
          : null,
    }),

    async generateImage({ prompt, aspectRatio = '3:4', imageSize = '1K' }) {
      return runGenerateContent({
        contents: prompt,
        aspectRatio,
        imageSize,
      });
    },

    async generateWithReferences({
      prompt,
      referenceImages = [],
      aspectRatio = '3:4',
      imageSize = '1K',
    }) {
      const parts = [{ text: prompt }];

      for (const ref of referenceImages) {
        if (!ref?.base64Data) continue;
        parts.push({
          text: `Character Visual Reference — ${ref.canonicalName} (ID: ${ref.characterId}, View: ${ref.label}${ref.notes ? `, Notes: ${ref.notes}` : ''}):`,
        });
        parts.push({
          inlineData: {
            data: ref.base64Data,
            mimeType: ref.mimeType || 'image/png',
          },
        });
      }

      return runGenerateContent({
        contents: parts,
        aspectRatio,
        imageSize,
      });
    },

    async editImage({ prompt, baseImage, aspectRatio = '3:4', imageSize = '1K' }) {
      if (!baseImage?.base64Data) {
        throw new ImageProviderError(
          'Base image data is required for editImage.',
          400,
          'MISSING_BASE_IMAGE',
          false,
        );
      }

      return runGenerateContent({
        contents: [
          { text: prompt },
          {
            inlineData: {
              data: baseImage.base64Data,
              mimeType: baseImage.mimeType || 'image/png',
            },
          },
        ],
        aspectRatio,
        imageSize,
      });
    },

    async getJobStatus() {
      return {
        supported: false,
        status: 'unsupported',
        message: 'Gemini image generation returns synchronously.',
      };
    },
  };
}
