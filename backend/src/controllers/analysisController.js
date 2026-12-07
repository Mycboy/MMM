import { analyzeChapterRequestSchema } from '../schemas/analysisSchema.js';
import {
  AiProviderError,
  getGeminiConfig,
} from '../services/geminiService.js';
import { analyzeChapter } from '../services/storyAnalysisService.js';

export function getAnalysisHealth(req, res) {
  res.json({
    status: 'ok',
    service: 'panelforge-analysis-api',
    ai: getGeminiConfig(),
  });
}

export async function postAnalyzeChapter(req, res) {
  const parsed = analyzeChapterRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: details[0]?.message || 'Invalid analysis request payload.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  try {
    const analysis = await analyzeChapter(parsed.data);
    res.status(200).json({ analysis });
  } catch (error) {
    console.error('[Analysis Error]', error?.code || 'ERROR', error?.message);
    if (error instanceof AiProviderError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }

    res.status(500).json({
      error: 'Unexpected error while analyzing story chapter.',
      code: 'INTERNAL_ERROR',
    });
  }
}
