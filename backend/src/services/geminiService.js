import { GoogleGenAI } from '@google/genai';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash';
const FALLBACK_GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
];
const TRANSIENT_STATUS_CODES = new Set([429, 503]);
const MAX_RETRIES_PER_MODEL = 1;

export class AiProviderError extends Error {
  constructor(message, statusCode = 500, code = 'AI_PROVIDER_ERROR') {
    super(message);
    this.name = 'AiProviderError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function extractReadableApiError(error) {
  const rawMessage =
    error?.message || 'Failed to communicate with the Gemini API.';
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Raw message is already plain text
  }
  return rawMessage;
}

function buildModelCandidates() {
  const configuredModel = process.env.GEMINI_MODEL?.trim();
  if (!configuredModel) {
    return FALLBACK_GEMINI_MODELS;
  }
  return [
    configuredModel,
    ...FALLBACK_GEMINI_MODELS.filter((m) => m !== configuredModel),
  ];
}

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  return {
    provider: 'gemini',
    model,
    configured: Boolean(apiKey),
  };
}

export async function generateStructuredJsonWithGemini({
  systemInstruction,
  prompt,
  responseJsonSchema,
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new AiProviderError(
      'GEMINI_API_KEY is not configured on the backend server. Set GEMINI_API_KEY in backend/.env to run story analysis.',
      503,
      'API_KEY_MISSING',
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const candidates = buildModelCandidates();
  let lastError = null;
  let lastStatus = 503;

  for (const model of candidates) {
    for (let attempt = 0; attempt <= MAX_RETRIES_PER_MODEL; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseJsonSchema,
          },
        });

        const rawText = response?.text;
        if (typeof rawText !== 'string' || !rawText.trim()) {
          throw new AiProviderError(
            'Gemini returned an empty response for this chapter chunk.',
            502,
            'EMPTY_AI_RESPONSE',
          );
        }

        return {
          rawText,
          model,
          provider: 'gemini',
        };
      } catch (error) {
        if (error instanceof AiProviderError) {
          throw error;
        }

        const status =
          typeof error?.status === 'number' && error.status >= 400
            ? error.status
            : 502;

        lastError = error;
        lastStatus = status;

        if (TRANSIENT_STATUS_CODES.has(status)) {
          if (attempt < MAX_RETRIES_PER_MODEL) {
            await delay(800);
            continue;
          }
          // Try next fallback model on persistent 429/503
          break;
        }

        // Non-transient error (e.g., 400/401/403) should surface immediately
        if (status !== 404) {
          throw new AiProviderError(
            extractReadableApiError(error),
            status,
            'GEMINI_REQUEST_FAILED',
          );
        }

        // On 404 model unavailable, try next fallback model
        break;
      }
    }
  }

  throw new AiProviderError(
    extractReadableApiError(lastError),
    lastStatus,
    'GEMINI_REQUEST_FAILED',
  );
}
