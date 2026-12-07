import { Router } from 'express';
import {
  postGenerateSceneStoryboard,
  postRegeneratePanel,
} from '../controllers/storyboardController.js';

const router = Router();

router.post('/scene', postGenerateSceneStoryboard);
router.post('/panel/regenerate', postRegeneratePanel);

export default router;
