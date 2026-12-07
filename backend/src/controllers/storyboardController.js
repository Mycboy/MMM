import {
  generateSceneStoryboardRequestSchema,
  regeneratePanelRequestSchema,
} from '../schemas/storyboardSchema.js';
import { AiProviderError } from '../services/geminiService.js';
import {
  planSceneStoryboard,
  regenerateStoryboardPanel,
} from '../services/storyboardService.js';

export async function postGenerateSceneStoryboard(req, res) {
  const parsed = generateSceneStoryboardRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: details[0]?.message || 'Invalid storyboard request payload.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  try {
    const storyboard = await planSceneStoryboard(parsed.data);
    res.status(200).json({ storyboard });
  } catch (error) {
    console.error('[Storyboard Error]', error?.code || 'ERROR', error?.message);
    if (error instanceof AiProviderError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }

    res.status(500).json({
      error: 'Unexpected error while generating scene storyboard.',
      code: 'INTERNAL_ERROR',
    });
  }
}

export async function postRegeneratePanel(req, res) {
  const parsed = regeneratePanelRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: details[0]?.message || 'Invalid panel regeneration payload.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  try {
    const result = await regenerateStoryboardPanel(parsed.data);
    res.status(200).json(result);
  } catch (error) {
    console.error(
      '[Panel Regenerate Error]',
      error?.code || 'ERROR',
      error?.message,
    );
    if (error instanceof AiProviderError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }

    res.status(500).json({
      error: 'Unexpected error while regenerating panel.',
      code: 'INTERNAL_ERROR',
    });
  }
}
