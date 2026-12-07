import { getImageProvider } from '../providers/image/index.js';
import { enqueueGenerationRequestSchema } from '../schemas/imageGenerationSchema.js';
import { generateCharacterReferenceRequestSchema } from '../schemas/characterReferenceSchema.js';
import { detectMissingVisualDetails } from '../services/characterReferencePromptBuilder.js';
import { defaultGenerationQueue } from '../services/generationQueueService.js';
import {
  deleteProjectGeneratedImages,
  readGeneratedImage,
} from '../storage/imageStorageService.js';

export function getImageHealth(req, res) {
  const provider = getImageProvider();
  res.json({
    status: 'ok',
    service: 'panelforge-image-api',
    image: provider.getStatus(),
  });
}

export function postEnqueueGeneration(req, res) {
  const parsed = enqueueGenerationRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: details[0]?.message || 'Invalid image generation payload.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  const providerStatus = getImageProvider().getStatus();
  if (!providerStatus.configured) {
    res.status(503).json({
      error:
        providerStatus.reason ||
        'Image generation provider is not configured in backend/.env.',
      code: 'IMAGE_PROVIDER_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const result = defaultGenerationQueue.enqueueBatch(parsed.data);
    res.status(202).json(result);
  } catch (error) {
    const status = error?.statusCode || 500;
    res.status(status).json({
      error: error?.message || 'Unable to enqueue image generation.',
      code: error?.code || 'QUEUE_ERROR',
    });
  }
}

export function postEnqueueCharacterReference(req, res) {
  const parsed = generateCharacterReferenceRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: details[0]?.message || 'Invalid character reference payload.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  const providerStatus = getImageProvider().getStatus();
  if (!providerStatus.configured) {
    res.status(503).json({
      error:
        providerStatus.reason ||
        'Image generation provider is not configured in backend/.env.',
      code: 'IMAGE_PROVIDER_NOT_CONFIGURED',
    });
    return;
  }

  if (
    parsed.data.viewType !== 'initial_design' &&
    !parsed.data.approvedBaseReference?.base64Data
  ) {
    res.status(400).json({
      error:
        'An approved initial character design is required before generating additional reference views.',
      code: 'APPROVED_BASE_DESIGN_REQUIRED',
    });
    return;
  }

  try {
    const missingDetails = detectMissingVisualDetails(parsed.data.character);
    const result = defaultGenerationQueue.enqueueCharacterReferenceJob(
      parsed.data,
    );
    res.status(202).json({
      ...result,
      missingDetails,
    });
  } catch (error) {
    const status = error?.statusCode || 500;
    res.status(status).json({
      error: error?.message || 'Unable to enqueue character reference generation.',
      code: error?.code || 'QUEUE_ERROR',
    });
  }
}

export function getProjectGenerationQueue(req, res) {
  const { projectId } = req.params;
  if (!projectId) {
    res.status(400).json({ error: 'projectId is required.' });
    return;
  }
  res.json(defaultGenerationQueue.getProjectQueue(projectId));
}

export function postPauseProjectQueue(req, res) {
  const { projectId } = req.params;
  res.json(defaultGenerationQueue.pauseProjectQueue(projectId));
}

export function postResumeProjectQueue(req, res) {
  const { projectId } = req.params;
  res.json(defaultGenerationQueue.resumeProjectQueue(projectId));
}

export function postCancelJob(req, res) {
  const job = defaultGenerationQueue.cancelJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Generation job not found.' });
    return;
  }
  res.json({ job });
}

export function postRetryJob(req, res) {
  const job = defaultGenerationQueue.retryJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Generation job not found.' });
    return;
  }
  res.json({ job });
}

export async function getStoredGeneratedImage(req, res) {
  const { projectId, panelId, fileName } = req.params;

  try {
    const file = await readGeneratedImage({ projectId, panelId, fileName });
    if (!file) {
      res.status(404).json({ error: 'Generated image not found.' });
      return;
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(file.buffer);
  } catch {
    res.status(400).json({ error: 'Invalid image request.' });
  }
}

export async function deleteProjectImagesEndpoint(req, res) {
  const { projectId } = req.params;
  try {
    defaultGenerationQueue.clearProjectQueue(projectId);
    await deleteProjectGeneratedImages(projectId);
    res.json({ status: 'deleted', projectId });
  } catch {
    res.status(400).json({ error: 'Invalid projectId.' });
  }
}
