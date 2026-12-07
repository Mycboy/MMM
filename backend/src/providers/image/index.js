import { createGeminiImageProvider } from './geminiImageProvider.js';
import { createOpenAIImageProvider } from './openaiImageProvider.js';
import { createUnconfiguredImageProvider } from './imageProviderInterface.js';

export function getImageProvider() {
  const providerName = process.env.IMAGE_PROVIDER?.trim().toLowerCase() || '';
  const apiKey = process.env.IMAGE_API_KEY?.trim() || '';
  const model = process.env.IMAGE_MODEL?.trim() || '';

  if (!providerName) {
    return createUnconfiguredImageProvider(
      'IMAGE_PROVIDER is not configured in backend/.env. Supported providers: "gemini-image" or "openai".',
    );
  }

  if (providerName === 'gemini-image' || providerName === 'gemini') {
    return createGeminiImageProvider({ apiKey, model });
  }

  if (providerName === 'openai') {
    return createOpenAIImageProvider({ apiKey, model });
  }

  return createUnconfiguredImageProvider(
    `Configured IMAGE_PROVIDER "${providerName}" is not supported. Supported providers: "gemini-image", "openai".`,
  );
}
