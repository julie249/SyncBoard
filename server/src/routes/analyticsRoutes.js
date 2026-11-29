import express from 'express';
import {
  getWorkspaceOverview,
  getWorkspaceMembersAnalytics,
  exportWorkspaceCSV
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceAuth.js';

const router = express.Router();

router.use(protect);

router.get('/workspace/:workspaceId/overview', requireWorkspaceMember, getWorkspaceOverview);
router.get('/workspace/:workspaceId/members', requireWorkspaceMember, getWorkspaceMembersAnalytics);
router.get('/workspace/:workspaceId/export', requireWorkspaceMember, exportWorkspaceCSV);

export default router;
