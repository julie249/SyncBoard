import express from 'express';
import {
  generateDescription,
  generateSubtasks,
  summarizeDiscussion
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/generate-description', generateDescription);
router.post('/generate-subtasks', generateSubtasks);
router.post('/summarize-discussion', summarizeDiscussion);

export default router;
