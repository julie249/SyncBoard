import express from 'express';
import {
  getWorkspaceAutomations,
  createAutomationRule,
  updateAutomationRule,
  deleteAutomationRule
} from '../controllers/automationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceAuth.js';

const router = express.Router();

router.use(protect);

router.get('/workspace/:workspaceId', requireWorkspaceMember, getWorkspaceAutomations);
router.post('/workspace/:workspaceId', requireWorkspaceMember, createAutomationRule);
router.put('/:ruleId', updateAutomationRule);
router.delete('/:ruleId', deleteAutomationRule);

export default router;
