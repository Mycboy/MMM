import { ImageProviderError } from './imageProviderInterface.js';

const OPENAI_IMAGES_ENDPOINT = 'https://api.openai.com/v1/images/generations';
const OPENAI_IMAGE_EDITS_ENDPOINT = 'https://api.openai.com/v1/images/edits';
const DEFAULT_OPENAI_IMAGE_MODEL = 'gpt-image-1';

function mapAspectRatioToOpenAISize(aspectRatio) {
  if (aspectRatio === '1:1') return '1024x1024';
  if (aspectRatio === '16:9' || aspectRatio === '3:2' || aspectRatio === '4:3') {
    return '1536x1024';
  }
  return '1024x1536';
}

function mapQualityToOpenAI(quality) {
  if (quality === '2K' || quality === '4K' || quality === 'high') return 'high';
  if (quality === '512' || quality === 'low') return 'low';
  return 'medium';
}

export function createOpenAIImageProvider({ apiKey, model }) {
  const resolvedModel = model?.trim() || DEFAULT_OPENAI_IMAGE_MODEL;

  const ensureKey = () => {
    if (!apiKey) {
      throw new ImageProviderError(
        'IMAGE_API_KEY is missing in backend/.env for openai image provider.',
        503,
        'IMAGE_API_KEY_MISSING',
        false,
      );
    }
  };

  return {
    name: 'openai',

    getStatus: () => ({
      provider: 'openai',
      model: resolvedModel,
      configured: Boolean(apiKey),
      supportsImageGeneration: true,
      supportsReferenceImages: true,
      supportsJobPolling: false,
      pricingNote:
        'OpenAI image requests incur usage fees based on selected quality and resolution.',
      reason: apiKey ? null : 'IMAGE_API_KEY is not set in backend/.env.',
    }),

    async generateImage({ prompt, aspectRatio = '3:4', imageSize = '1K' }) {
      ensureKey();

      const response = await fetch(OPENAI_IMAGES_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: resolvedModel,
          prompt,
          size: mapAspectRatioToOpenAISize(aspectRatio),
          quality: mapQualityToOpenAI(imageSize),
          output_format: 'png',
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        throw new ImageProviderError(
          data?.error?.message || 'OpenAI image generation failed.',
          response.status,
          'OPENAI_IMAGE_FAILED',
          retryable,
        );
      }

      const images = (data?.data || [])
        .filter((item) => item?.b64_json)
        .map((item) => ({
          buffer: Buffer.from(item.b64_json, 'base64'),
          mimeType: 'image/png',
        }));

      if (images.length === 0) {
        throw new ImageProviderError(
          'OpenAI image API returned no image data.',
          502,
          'EMPTY_IMAGE_RESPONSE',
          true,
        );
      }

      return {
        provider: 'openai',
        model: resolvedModel,
        images,
      };
    },

    async generateWithReferences({
      prompt,
      referenceImages = [],
      aspectRatio = '3:4',
      imageSize = '1K',
    }) {
      ensureKey();
      if (referenceImages.length === 0) {
        return this.generateImage({ prompt, aspectRatio, imageSize });
      }

      const form = new FormData();
      form.append('model', resolvedModel);
      form.append('prompt', prompt);
      form.append('size', mapAspectRatioToOpenAISize(aspectRatio));
      form.append('quality', mapQualityToOpenAI(imageSize));

      referenceImages.forEach((ref, idx) => {
        if (!ref?.base64Data) return;
        const buf = Buffer.from(ref.base64Data, 'base64');
        const blob = new Blob([buf], { type: ref.mimeType || 'image/png' });
        form.append('image[]', blob, `ref_${idx + 1}.png`);
      });

      const response = await fetch(OPENAI_IMAGE_EDITS_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        throw new ImageProviderError(
          data?.error?.message || 'OpenAI reference image generation failed.',
          response.status,
          'OPENAI_IMAGE_FAILED',
          retryable,
        );
      }

      const images = (data?.data || [])
        .filter((item) => item?.b64_json)
        .map((item) => ({
          buffer: Buffer.from(item.b64_json, 'base64'),
          mimeType: 'image/png',
        }));

      return {
        provider: 'openai',
        model: resolvedModel,
        images,
      };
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
      return this.generateWithReferences({
        prompt,
        referenceImages: [baseImage],
        aspectRatio,
        imageSize,
      });
    },

    async getJobStatus() {
      return {
        supported: false,
        status: 'unsupported',
        message: 'OpenAI image generation returns synchronously.',
      };
    },
  };
}
