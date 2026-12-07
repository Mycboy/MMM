import { Router } from 'express';
import {
  getAnalysisHealth,
  postAnalyzeChapter,
} from '../controllers/analysisController.js';

const router = Router();

router.get('/health', getAnalysisHealth);
router.post('/chapter', postAnalyzeChapter);

export default router;
