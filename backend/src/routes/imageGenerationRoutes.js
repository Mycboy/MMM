import { Router } from 'express';
import {
  deleteProjectImagesEndpoint,
  getImageHealth,
  getProjectGenerationQueue,
  getStoredGeneratedImage,
  postCancelJob,
  postEnqueueCharacterReference,
  postEnqueueGeneration,
  postPauseProjectQueue,
  postResumeProjectQueue,
  postRetryJob,
} from '../controllers/imageGenerationController.js';

const router = Router();

router.get('/health', getImageHealth);
router.post('/generate', postEnqueueGeneration);
router.post('/character-reference', postEnqueueCharacterReference);
router.get('/queue/:projectId', getProjectGenerationQueue);
router.post('/queue/:projectId/pause', postPauseProjectQueue);
router.post('/queue/:projectId/resume', postResumeProjectQueue);
router.post('/jobs/:jobId/cancel', postCancelJob);
router.post('/jobs/:jobId/retry', postRetryJob);
router.get('/files/:projectId/:panelId/:fileName', getStoredGeneratedImage);
router.delete('/projects/:projectId', deleteProjectImagesEndpoint);

export default router;
