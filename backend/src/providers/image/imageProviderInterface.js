export class ImageProviderError extends Error {
  constructor(
    message,
    statusCode = 500,
    code = 'IMAGE_PROVIDER_ERROR',
    retryable = false,
  ) {
    super(message);
    this.name = 'ImageProviderError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
  }
}

export function extractReadableProviderError(error) {
  const raw = error?.message || 'Image generation provider request failed.';
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Plain text message
  }
  return raw;
}

export function createUnconfiguredImageProvider(reason) {
  const error = () =>
    new ImageProviderError(
      reason ||
        'Image generation provider is not configured. Set IMAGE_PROVIDER, IMAGE_API_KEY, and IMAGE_MODEL in backend/.env.',
      503,
      'IMAGE_PROVIDER_NOT_CONFIGURED',
      false,
    );

  return {
    name: 'unconfigured',
    getStatus: () => ({
      provider: process.env.IMAGE_PROVIDER?.trim() || 'none',
      model: process.env.IMAGE_MODEL?.trim() || null,
      configured: false,
      supportsImageGeneration: false,
      supportsReferenceImages: false,
      supportsJobPolling: false,
      pricingNote: null,
      reason:
        reason ||
        'Configure IMAGE_PROVIDER, IMAGE_API_KEY, and IMAGE_MODEL in backend/.env to enable artwork generation.',
    }),
    async generateImage() {
      throw error();
    },
    async editImage() {
      throw error();
    },
    async generateWithReferences() {
      throw error();
    },
    async getJobStatus() {
      return {
        supported: false,
        status: 'unsupported',
        message: 'No image generation provider is configured.',
      };
    },
  };
}
